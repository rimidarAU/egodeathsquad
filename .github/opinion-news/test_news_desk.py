"""Tests for the news desk: no network and no paid calls. Run: python test_news_desk.py"""
import json
import unittest
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import news_desk as desk

END = datetime(2026, 1, 5, 10, tzinfo=timezone.utc)
START = END - timedelta(hours=1)


def story(n, title="Council buys 12 new benches", summary="The benches cost $400 each.", minutes=30):
    return {"id": n, "outlet": "Test", "title": f"{title} {'abcdefgh'[n]}", "summary": summary,
            "link": f"https://example.com/{n}", "published": START + timedelta(minutes=minutes)}


def segment(n, **changes):
    return dict({"story": n, "title": "On benches", "report": "Test reports a council has bought 12 benches.",
                 "opinion": ["A bench is a chair with ambition.", "I am in favour."]}, **changes)


class FakeClient:
    """Stands in for the API: returns the prepared answers in order, in the shape that was asked for."""
    def __init__(self, *answers, stop="end_turn"):
        self.answers, self.stop, self.calls = list(answers), stop, []
        self.beta = SimpleNamespace(messages=SimpleNamespace(parse=self.parse))

    def parse(self, **request):
        self.calls.append(request)
        return SimpleNamespace(stop_reason=self.stop, usage=SimpleNamespace(input_tokens=1, output_tokens=1),
                               parsed_output=request["output_format"].model_validate(self.answers.pop(0)))


class Feeds(unittest.TestCase):
    def test_parse(self):
        rss = b"""<rss><channel><item><title>A &amp;amp; B</title><link>https://example.com/a</link>
          <description>&lt;p&gt;Hello &lt;b&gt;there&lt;/b&gt;&lt;/p&gt;</description>
          <pubDate>Mon, 05 Jan 2026 20:30:00 +1100</pubDate></item>
          <item><title>No date</title><link>https://example.com/b</link></item>
          <item><title>Bad link</title><link>https://example.com/&gt;x</link><pubDate>Mon, 05 Jan 2026 09:30:00 GMT</pubDate></item>
          </channel></rss>"""
        found = desk.parse_feed("Test", rss)
        self.assertEqual([(s["title"], s["summary"]) for s in found], [("A & B", "Hello there")])
        self.assertEqual(found[0]["published"], START + timedelta(minutes=30))

    def test_dtd_refused(self):
        with self.assertRaises(ValueError):
            desk.parse_feed("Test", b'<!DOCTYPE x [<!ENTITY a "b">]><rss/>')

    def test_hour_filter_and_repeats(self):
        stories = [story(1), story(1), story(2, minutes=-1), story(3, minutes=60),
                   story(4, title="Man charged over bench"), story(5, summary="Two people were killed."),
                   story(6, title="320 days in a bunker on Ukraine's frontline")]
        self.assertEqual([s["link"] for s in desk.suitable(stories, START, END)], ["https://example.com/1"])

    def test_world_news_off_limits(self):
        for title in ("Iran warns of revenge after attacks", "Migrant recounts ordeal at camp", "Winter storm threatens travel",
                      "Tribunal quashes vilification decision", "Leader detained after coup"):
            with self.subTest(title):
                self.assertTrue(desk.OFF_LIMITS.search(title))
        for title in ("Senate passes farm bill", "Ben Stokes named captain", "Museum reopens after repairs"):
            with self.subTest(title):
                self.assertFalse(desk.OFF_LIMITS.search(title))


class Rules(unittest.TestCase):
    def test_good(self):
        self.assertIsNone(desk.rule_break(segment(1), [story(1)]))
        self.assertIsNone(desk.rule_break(segment(1, opinion=["The council's bench isn't wrong.", "Nor am I."]), [story(1)]))

    def test_bad(self):
        for name, changes in {
            "unknown source": {"story": 9},
            "new number": {"report": "Test reports a council has bought 13 benches."},
            "quotation": {"opinion": ["The mayor said \u201csit\u201d.", "Quite."]},
            "single quotes": {"opinion": ["The mayor said 'sit'.", "Quite."]},
            "too long": {"opinion": ["a" * 171, "b"]},
            "too few lines": {"opinion": ["One."]},
            "address": {"opinion": ["See www.example.com", "Quite."]},
            "off limits": {"opinion": ["The bench will be charged.", "Quite."]},
        }.items():
            with self.subTest(name):
                self.assertIsNotNone(desk.rule_break(segment(1, **changes), [story(1)]))


class Script(unittest.TestCase):
    stories = [story(n) for n in range(1, 6)]

    def test_checker_and_missing_verdicts_drop(self):
        client = FakeClient({"segments": [segment(n) for n in (1, 2, 3, 3, 4)]},
                            {"verdicts": [{"segment": 1, "can_air": True, "reason": ""},
                                          {"segment": 2, "can_air": False, "reason": "unfair"}]})
        passed, dropped = desk.write_script(client, "m", self.stories)
        self.assertEqual([s["story"] for s in passed], [1])
        self.assertEqual([r for _, r in dropped], ["repeats a story", "unfair"] + ["the checker gave no verdict"] * 2)
        self.assertEqual(len(json.loads(client.calls[1]["messages"][0]["content"])), 4)

    def test_refusal_raises(self):
        with self.assertRaises(RuntimeError):
            desk.write_script(FakeClient({"segments": []}, stop="refusal"), "m", self.stories)

    def test_page_script(self):
        text = desk.page_script(END, [{"title": "A\u2028B"}])
        data = json.loads(text.split("window.KNNHour = ")[1].rstrip(";\n"))
        self.assertEqual(data, {"covers": int(START.timestamp()) // 3600, "segments": [{"title": "A B"}]})

    def test_report_escapes_feed_text(self):
        bad = dict(story(1), title="<img src=x> [a](b)")
        text = desk.report(START, END, [("Test", [bad], None)], [bad], [segment(1)], [], "ok")
        self.assertNotRegex(text, r"(?<!\\)<img|(?<!\\)\[a")


if __name__ == "__main__":
    unittest.main()
