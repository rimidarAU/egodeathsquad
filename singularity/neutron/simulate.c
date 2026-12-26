/* Runs all ten million mergers and merges them. See merge.js for the equations; the two must stay in step.
   Build and run:  gcc -O3 -march=native -ffp-contract=off -fopenmp simulate.c -o simulate -lm && ./simulate > merged.js
   With numbers as arguments it prints those pairs instead, to compare with merge.js. */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define TOTAL 10000000
#define REAL 3120.0
#define LAST 0.04
#define SUN 1.476625038
#define LIGHT 299792.458
#define H 0.02
#define PI M_PI
#define C1 157       /* one every 20 seconds to minute 52 */
#define C2 81        /* the last 40 milliseconds */
#define ROWS 90
#define FAR 2600.0   /* top of the distance map, km */
#define HIGH 2400.0  /* top of the pitch map, Hz */
typedef struct { int type; double ms, m, R, spin, chi, tide, quad, q; } Star;
typedef struct { int group, tries, N; Star a, b; double M, eta, limit, g13, k[7], w, em, dip, vc, t[402], p[402], dt[402], dp[402], hm, ha, hq, wait; } Pair;
typedef struct { double v, r, turns, phase; } State;

static double hash(uint32_t n, uint32_t k) {
  uint32_t h = (n ^ ((k + 1) * 0x9e3779b9u)) * 0x85ebca6bu;
  h = (h ^ (h >> 13)) * 0xc2b2ae35u; h = (h ^ (h >> 16)) * 0x27d4eb2fu;
  return (h ^ (h >> 15)) / 4294967296.0;
}
static int typeOf(int g, double u) { return g == 0 ? 0 : g == 1 ? (int)(4 * u) : g == 2 ? 1 + (int)(3 * u) : 3; }
static Star star(uint32_t n, int k, int type, double ms, double R) {
  double m = ms * SUN, c = m / R, s = ms / R, I = 0.237 * m * R * R * (1 + 4.2 * s + 90 * s * s * s * s);
  double spin = type & 1 ? (30 + 686 * hash(n, k)) * (hash(n, k + 1) < 0.5 ? -1 : 1) : 0;
  double ln = (0.0355 - sqrt(0.0355 * 0.0355 - 4 * 0.000705 * (0.36 - c))) / (2 * 0.000705);
  Star o = { type, ms, m, R, spin, I * 2 * PI * spin / LIGHT / (m * m), exp(ln), exp(0.194 + ln * (0.0936 + ln * (0.0474 + ln * (-0.00421 + ln * 0.000123)))),
    type & 2 ? (0.05 + 0.25 * hash(n, k + 2)) * (hash(n, k + 3) < 0.5 ? -1 : 1) : 0 };
  return o;
}
static inline void slope(const Pair *f, double u, double *o) {
  double v = exp(u), x = v * v, x2 = x * x; const double *k = f->k;
  double B = 1 + x * k[0] + x * v * k[1] + x2 * k[2] + x2 * v * k[3] + x2 * x * (k[4] - 856 / 105.0 * 2 * u) + x2 * x * v * k[5] + x2 * x2 * x * k[6];
  o[0] = 1 / (x2 * x * (f->w * x * (B + f->em) + f->dip)); o[1] = o[0] * v * x / f->M;
}
static void make(uint32_t n, Pair *f) {
  double u = hash(n, 0); int g = u < 0.4 ? 0 : u < 0.8 ? 1 : u < 0.9 ? 2 : 3, t1 = typeOf(g, hash(n, 1)), t2 = typeOf(g, hash(n, 2)), k, i;
  double top = 2.05 + 0.3 * hash(n, 3), R = 11.2 + 1.8 * hash(n, 4), limit = (2.38 - 3.606 * top * SUN / R) * top, need = 0; Star a, b;
  for (k = 0; k < 400; k++) {
    a = star(n, 5, t1, 1.2 + (0.95 * top - 1.2) * hash(n, 20 + 2 * k), R); b = star(n, 9, t2, 1.2 + (0.95 * top - 1.2) * hash(n, 21 + 2 * k), R);
    need = limit * (1 + 0.1 * fmax(0, (a.ms * a.chi + b.ms * b.chi) / (a.ms + b.ms)));
    if (a.ms + b.ms > need) break;
  }
  double M = a.m + b.m, X = a.m / M, Y = b.m / M, e = X * Y, g13 = cbrt(1 - a.q * b.q), L = a.q * Y + b.q * X, D = a.q - b.q;
  f->group = g; f->a = a; f->b = b; f->M = M; f->eta = e; f->limit = need; f->tries = k + 1; f->g13 = g13;
  f->k[0] = -743 / 336.0 - 11 / 4.0 * e;
  f->k[1] = 4 * PI - ((113 / 12.0 * X * X + 25 / 4.0 * e) * a.chi + (113 / 12.0 * Y * Y + 25 / 4.0 * e) * b.chi);
  f->k[2] = 34103 / 18144.0 + 13661 / 2016.0 * e + 59 / 18.0 * e * e + 79 / 8.0 * e * a.chi * b.chi + (5 * a.quad + 1 / 16.0) * X * X * a.chi * a.chi + (5 * b.quad + 1 / 16.0) * Y * Y * b.chi * b.chi;
  f->k[3] = -(4159 / 672.0 + 189 / 8.0 * e) * PI;
  f->k[4] = 16447322263 / 139708800.0 - 1712 / 105.0 * 0.5772156649015329 + 16 / 3.0 * PI * PI + (451 / 48.0 * PI * PI - 56198689 / 217728.0) * e + 541 / 896.0 * e * e - 5605 / 2592.0 * e * e * e - 856 / 105.0 * log(16);
  f->k[5] = (-4415 / 4032.0 + 358675 / 6048.0 * e + 91495 / 1512.0 * e * e) * PI;
  f->k[6] = 6 * ((12 - 11 * X) * X * X * X * X * a.tide + (12 - 11 * Y) * Y * Y * Y * Y * b.tide);
  f->w = 32 / 5.0 * e / M * g13 * g13; f->em = L * L / 4; f->dip = 2 / 3.0 * e / M * D * D; f->vc = sqrt(M * g13 / (2 * R));
  double T = REAL * LIGHT, y = log(f->vc), p0[2], p1[2], p2[2], t = 0, ph = 0; slope(f, y, p0);
  f->t[0] = f->p[0] = 0; f->dt[0] = p0[0]; f->dp[0] = p0[1];
  for (i = 0; t < T && i < 400; i++) {
    slope(f, y - H / 2, p1); slope(f, y - H, p2); t += H / 6 * (p0[0] + 4 * p1[0] + p2[0]); ph += H / 6 * (p0[1] + 4 * p1[1] + p2[1]);
    y -= H; p0[0] = p2[0]; p0[1] = p2[1]; f->t[i + 1] = t; f->p[i + 1] = ph; f->dt[i + 1] = p0[0]; f->dp[i + 1] = p0[1];
  }
  f->N = i;
  double q = fmin(a.m, b.m) / fmax(a.m, b.m), c1 = a.m >= b.m ? a.chi : b.chi, c2 = a.m >= b.m ? b.chi : a.chi, s = (c1 + c2 * q * q) / (1 + q * q), x = f->vc * f->vc;
  f->hm = (a.ms + b.ms) * (1 - 0.5 * e * g13 * g13 * x * (1 - (9 + e) / 12 * x));
  f->ha = s + s * e * (-0.1229 * s + 0.4537 * e - 2.8904) + e * (2 * sqrt(3) - 3.5171 * e + 2.5763 * e * e); f->hq = (a.q * a.m + b.q * b.m) / (f->hm * SUN);
  f->wait = 0.5 + 1.2 * exp(-((a.ms + b.ms) / need - 1) / 0.08);
}
static inline double cub(const double *y, const double *d, int i, double x) { double c = y[i + 1] - y[i], a = d[i] * H, b = d[i + 1] * H; return y[i] + x * (a + x * (3 * c - 2 * a - b + x * (a + b - 2 * c))); }
static State state(const Pair *f, double left, int bits) {
  double T = left * LIGHT, a = 0, b = 1, m; int lo = 0, hi = f->N, k; State e;
  while (hi - lo > 1) { k = (lo + hi) >> 1; if (f->t[k] <= T) lo = k; else hi = k; }
  for (k = 0; k < bits; k++) { m = (a + b) / 2; if (cub(f->t, f->dt, lo, m) <= T) a = m; else b = m; }
  e.v = f->vc * exp(-(lo + a) * H); e.r = f->M * f->g13 / (e.v * e.v); e.turns = LIGHT * e.v * e.v * e.v / f->M / (2 * PI); e.phase = cub(f->p, f->dp, lo, a); return e;
}
static int cmp(const void *x, const void *y) { double a = *(const double *)x, b = *(const double *)y; return (a > b) - (a < b); }
static void five(float *v, const unsigned char *in, int bit, char *out) {
  double p[5] = {0, 0.05, 0.5, 0.95, 1}, *t = malloc(8L * TOTAL); long n, m = 0; for (n = 0; n < TOTAL; n++) if (in[n] >> bit & 1) t[m++] = v[n];
  qsort(t, m, sizeof *t, cmp); out += sprintf(out, "["); for (int i = 0; i < 5; i++) out += sprintf(out, "%s%.5g", i ? ", " : "", m ? t[(long)(p[i] * (m - 1) + 0.5)] : 0); sprintf(out, "]"); free(t);
}
static void grids(const char *name, long (*g)[ROWS], int cols) {
  const char *code = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; printf("  %s: [", name);
  for (int k = 0; k < 5; k++) {
    long top = 1; for (int i = 0; i < cols; i++) for (int j = 0; j < ROWS; j++) if (g[k * cols + i][j] > top) top = g[k * cols + i][j];
    printf("%s\n    '", k ? "," : ""); for (int i = 0; i < cols; i++) for (int j = 0; j < ROWS; j++) { long c = g[k * cols + i][j]; int d = (int)ceil(63 * pow((double)c / top, 0.4)); putchar(code[d > 63 ? 63 : d]); } printf("'");
  }
  printf("\n  ]");
}
static long maps[5 * C1][ROWS], ends[5 * C2][ROWS];
int main(int argc, char **argv) {
  if (argc > 1) {
    Pair *f = malloc(sizeof *f);
    for (int i = 1; i < argc; i++) { make(atol(argv[i]), f); State a = state(f, REAL, 45), b = state(f, 60, 45), c = state(f, 0.01, 45);
      printf("%s %d %d %d %.12g %.12g %.12g %.12g %.12g %.12g %.12g %.12g\n", argv[i], f->group, f->a.type, f->b.type, f->M, a.r, a.phase, b.r, c.turns, f->hm, f->ha, f->wait); }
    return 0;
  }
  /* sets: 0-3 the four groups, 4 all, 5 neither star charged and neither turning, 6 turning but no charge, 7 any charge */
  unsigned char *in = malloc(TOTAL); float *v[8]; for (int i = 0; i < 8; i++) v[i] = malloc(4L * TOTAL); long count[4] = {0}, pairs[16] = {0}, failed = 0;
  #pragma omp parallel
  { Pair *f = malloc(sizeof *f); long (*mp)[ROWS] = calloc(5 * C1, sizeof *mp), (*en)[ROWS] = calloc(5 * C2, sizeof *en);
    #pragma omp for schedule(dynamic, 1024) reduction(+ : count, pairs, failed)
    for (long n = 0; n < TOTAL; n++) {
      make(n, f); int i, g = f->group, t = f->a.type | f->b.type, ok = f->tries <= 400 && f->N < 400 && f->a.ms + f->b.ms > f->limit && f->ha * f->ha + f->hq * f->hq < 1; double last = 1e300; State e, s0, s1;
      int b1[C1], b2[C2];
      for (i = 0; i < C1; i++) { e = state(f, REAL - i * 20.0, 20); if (!(e.r < last && e.r > 0)) ok = 0; last = e.r; b1[i] = (int)fmax(0, fmin(ROWS - 1, e.r / FAR * ROWS)); }
      last = 0;
      for (i = 0; i < C2; i++) { e = state(f, LAST * (1 - i / (C2 - 1.0)), 20); if (!(e.turns > last && isfinite(e.turns))) ok = 0; last = e.turns; b2[i] = (int)fmax(0, fmin(ROWS - 1, 2 * e.turns / HIGH * ROWS)); }
      s0 = state(f, REAL, 40); s1 = state(f, 0, 40);
      for (i = 0; i < f->N; i++) if (!(f->dt[i] > 0)) ok = 0;
      if (!ok) { failed++; in[n] = 0; continue; }
      count[g]++; pairs[f->a.type * 4 + f->b.type]++; in[n] = 1 << g | 16 | (t == 0 ? 32 : t == 1 ? 64 : 128);
      v[0][n] = s0.r; v[1][n] = s0.phase / (2 * PI); v[2][n] = 2 * s1.turns; v[3][n] = f->hm; v[4][n] = f->ha; v[5][n] = s0.turns; v[6][n] = s1.r * s1.turns * 2 * PI / LIGHT; v[7][n] = f->a.ms + f->b.ms;
      for (i = 0; i < C1; i++) { mp[g * C1 + i][b1[i]]++; mp[4 * C1 + i][b1[i]]++; }
      for (i = 0; i < C2; i++) { en[g * C2 + i][b2[i]]++; en[4 * C2 + i][b2[i]]++; }
    }
    #pragma omp critical
    { for (int i = 0; i < 5 * C1; i++) for (int j = 0; j < ROWS; j++) maps[i][j] += mp[i][j]; for (int i = 0; i < 5 * C2; i++) for (int j = 0; j < ROWS; j++) ends[i][j] += en[i][j]; } }
  static char text[64][120];
  #pragma omp parallel for schedule(dynamic, 1)
  for (int i = 0; i < 64; i++) five(v[i / 8], in, i % 8, text[i]);
  const char *name[8] = {"start", "turns", "pitch", "hole", "spin", "rate", "speed", "mass"};
  printf("/* Made by simulate.c: %d mergers, merged. Lists of five are lowest, 5%%, middle, 95%%, highest. Each has eight sets:\n   the four groups, all, then neither spin nor charge, spin but no charge, any charge.\n   start: km apart at minute 0. turns: orbits left at minute 0. pitch: Hz at contact. hole: mass in Suns. rate: turns a second at minute 0.\n   speed: how fast one star passes the other at contact, 1 = light. mass: both stars together, in Suns.\n   maps: every 20 s to minute 52, by distance, 0 to %.0f km. ends: the last 40 ms, by pitch, 0 to %.0f Hz. */\nwindow.MERGED = {\n", TOTAL, FAR, HIGH);
  printf("  total: %d, failed: %ld, rows: %d, far: %.0f, high: %.0f,\n  count: [%ld, %ld, %ld, %ld],\n  pairs: [", TOTAL, failed, ROWS, FAR, HIGH, count[0], count[1], count[2], count[3]);
  for (int i = 0; i < 16; i++) printf("%s%ld", i ? ", " : "", pairs[i]);
  printf("],\n");
  for (int i = 0; i < 8; i++) { printf("  %s: [", name[i]); for (int k = 0; k < 8; k++) printf("%s%s", k ? ", " : "", text[i * 8 + k]); printf("],\n"); }
  grids("maps", maps, C1); printf(",\n"); grids("ends", ends, C2); printf("\n};\n");
  return 0;
}
