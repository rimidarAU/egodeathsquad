/* Runs all ten million astronauts and merges them. See plunge.js for the equations; the two must stay in step. The stars come from ../neutron/simulate.c.
   Build and run:  gcc -O3 -march=native -ffp-contract=off -fopenmp simulate.c -o simulate -lm && ./simulate > merged.js
   With numbers as arguments it prints those runs instead, to compare with plunge.js. */
#define main neutron_main
#include "../neutron/simulate.c"
#undef main
#define FALLT (REAL * LIGHT)
#define TOPD 1800000.0 /* top of the distance map, km */
#define SX 160         /* the plan of the plunge: km from the middle, 0.75 km a cell */
#define SY 80
#define CELL 0.75
#define LEFT 90.0
#define KG 300.0
#define TALL 1.9
typedef struct { double at, lat, lon, spin, way, start, base, rTouch, rHole, drift, rp, end, cross, last, toEdge, lost, speed, pull, wave, unit, phi; int caught, n; double x[601][3], r[601], tau[601]; } Fall;

static inline double clk(double M, double r0, double r) { double k = sqrt(r0 / (2 * M) - 1), g = sqrt(fmax(0, r0 / r - 1)), n = 2 * atan(g); return 2 * M * (log((k + g) / (k - g)) + k * (n + r0 / (4 * M) * (n + sin(n)))); }
static inline double watch(double M, double r0, double r) { double n = 2 * atan(sqrt(fmax(0, r0 / r - 1))); return sqrt(r0 * r0 * r0 / (8 * M)) * (n + sin(n)); }
static inline double lag(double M, double R, double r) { return r + 2 * M * log((r - 2 * M) / (2 * R - 2 * M)); }
static inline void rate(double a, double q, const double *x, const double *k, double k0, double *o) {
  double w = x[0] * x[0] + x[1] * x[1] + x[2] * x[2] - a * a, r2 = 0.5 * (w + sqrt(w * w + 4 * a * a * x[2] * x[2])), r = sqrt(r2), A = r2 + a * a, D = r2 * r2 + a * a * x[2] * x[2];
  double l0 = (r * x[0] + a * x[1]) / A, l1 = (r * x[1] - a * x[0]) / A, l2 = x[2] / r, nu = r2 * (2 * r - q * q), f = nu / D, S = -k0 + l0 * k[0] + l1 * k[1] + l2 * k[2];
  double g0 = x[0] * r * r2 / D, g1 = x[1] * r * r2 / D, g2 = x[2] * r * A / D, p = x[0] * k[0] + x[1] * k[1], Q = x[1] * k[0] - x[0] * k[1];
  double Sr = p / A - 2 * r * (r * p + a * Q) / (A * A) - x[2] * k[2] / r2, fr = (6 * r2 - 2 * q * q * r) / D - nu * 4 * r * r2 / (D * D), h = 0.5 * S * S, e = f * S;
  o[0] = k[0] - e * l0; o[1] = k[1] - e * l1; o[2] = k[2] - e * l2;
  o[3] = h * fr * g0 + e * ((r * k[0] - a * k[1]) / A + Sr * g0); o[4] = h * fr * g1 + e * ((r * k[1] + a * k[0]) / A + Sr * g1); o[5] = h * (fr * g2 - nu * 2 * a * a * x[2] / (D * D)) + e * (k[2] / r + Sr * g2);
  o[6] = -k0 + e; o[7] = r;
}
/* the hole the stars leave: spin from Barausse & Rezzolla 2009, charge compared with the hole's own mass */
static void mend(Pair *f) {
  Star a = f->a.m >= f->b.m ? f->a : f->b, b = f->a.m >= f->b.m ? f->b : f->a; double q = b.m / a.m, e = f->eta, c = (a.chi + b.chi * q * q) / (1 + q * q);
  f->ha = c + c * e * (-0.1229 * c + 0.4537 * e - 2.8904) + e * (2 * sqrt(3) - 3.5171 * e + 2.5763 * e * e); f->hq = (a.q * a.m + b.q * b.m) / (f->hm * SUN);
}
static double news(const Pair *f, const Fall *s, double when) { double a = 60, b = 1400, c; for (int j = 0; j < 50; j++) { c = (a + b) / 2; if (clk(f->M, s->start, c) - s->base - lag(f->M, f->a.R, c) > when) a = c; else b = c; } return (a + b) / 2; }
static double tauAt(const Fall *s, double r) { int i = 0; while (i < s->n - 2 && s->r[i + 1] > r) i++; double z = (log(s->r[i]) - log(r)) / (log(s->r[i]) - log(s->r[i + 1])); return s->tau[i] + z * (s->tau[i + 1] - s->tau[i]); }
static void fall(uint32_t n, const Pair *f, Fall *s) {
  double M = f->M, lo = 1e5, hi = 1e7, m; int i, j;
  s->at = 500 + 700 * hash(n, 900); s->lat = asin(2 * hash(n, 901) - 1); s->lon = 2 * PI * hash(n, 902); s->spin = 2.4 * M * sqrt(hash(n, 903)); s->way = 2 * PI * hash(n, 904);
  for (i = 0; i < 60; i++) { m = (lo + hi) / 2; if (clk(M, m, s->at) > FALLT) hi = m; else lo = m; } s->start = (lo + hi) / 2; s->base = clk(M, s->start, s->at);
  s->rTouch = news(f, s, 0); s->rHole = news(f, s, f->wait * 1e-3 * LIGHT); s->drift = s->spin / s->start * LIGHT * 1000;
  double cl = cos(s->lat), sl = sin(s->lat), co = cos(s->lon), so = sin(s->lon), dir[3] = {cl * co, cl * so, sl}, nth[3] = {-sl * co, -sl * so, cl}, est[3] = {-so, co, 0};
  double h = f->hm * SUN, a = f->ha, q = f->hq, r = s->rHole, E2 = 1 - 2 * M / s->start, vr = -sqrt(E2 - (1 - 2 * M / r) * (1 + s->spin * s->spin / (r * r))), vt = s->spin / r, x[3], v[3], k[3], z[3] = {0, 0, 0}, o1[8], o2[8], o3[8], o4[8], X[3], K[3];
  s->unit = h; s->rp = 1 + sqrt(1 - a * a - q * q); s->end = fmax(0.34, (2 - s->rp) * 1.2);
  for (j = 0; j < 3; j++) { x[j] = dir[j] * r / h; v[j] = dir[j] * vr + (cos(s->way) * est[j] + sin(s->way) * nth[j]) * vt; }
  rate(a, q, x, z, -1, o1); double rr = o1[7], A = rr * rr + a * a, l[3] = {(rr * x[0] + a * x[1]) / A, (rr * x[1] - a * x[0]) / A, x[2] / rr}, F = rr * rr * (2 * rr - q * q) / (rr * rr * rr * rr + a * a * x[2] * x[2]);
  double ls = l[0] * v[0] + l[1] * v[1] + l[2] * v[2], G = 1 + v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + F * ls * ls, B = F * ls, ut = (B + sqrt(B * B + (1 - F) * G)) / (1 - F), k0 = -ut + F * (ut + ls), tau = 0, d;
  for (j = 0; j < 3; j++) k[j] = v[j] + F * (ut + ls) * l[j];
  s->caught = 0;
#define SHIFT(o, y) for (j = 0; j < 3; j++) { X[j] = x[j] + (y) * o[j]; K[j] = k[j] + (y) * o[j + 3]; }
  for (i = 0; i < 600; i++) {
    rate(a, q, x, k, k0, o1); s->r[i] = o1[7]; s->tau[i] = tau; memcpy(s->x[i], x, sizeof x); s->n = i + 1; if (o1[7] < s->end) { s->caught = 1; break; }
    d = 0.04 * o1[7] / sqrt(fmax(2 / o1[7], o1[0] * o1[0] + o1[1] * o1[1] + o1[2] * o1[2])); SHIFT(o1, d / 2) rate(a, q, X, K, k0, o2); SHIFT(o2, d / 2) rate(a, q, X, K, k0, o3); SHIFT(o3, d) rate(a, q, X, K, k0, o4);
    for (j = 0; j < 3; j++) { x[j] += d / 6 * (o1[j] + 2 * o2[j] + 2 * o3[j] + o4[j]); k[j] += d / 6 * (o1[j + 3] + 2 * o2[j + 3] + 2 * o3[j + 3] + o4[j + 3]); }
    tau += d;
  }
  if (!s->caught) return;
  s->cross = tauAt(s, s->rp); s->last = tauAt(s, s->end);
  s->toEdge = (watch(M, s->start, s->rHole) - watch(M, s->start, s->rTouch) + s->cross * h) / LIGHT * 1e3; s->lost = (clk(M, s->start, s->rTouch) - watch(M, s->start, s->rTouch)) / LIGHT * 1e3;
  s->speed = sqrt(1 - (1 - 2 * M / s->rTouch) / (1 - 2 * M / s->start)); s->pull = KG * 2 * M * LIGHT * LIGHT / (s->rTouch * s->rTouch * s->rTouch) * TALL / 8;
  s->wave = (1 + sl * sl) * f->eta * f->g13 * f->g13 * M * f->vc * f->vc / s->rTouch * TALL * 1000;
}
static long dist[5 * C1][ROWS], plan[5 * SX][SY];
static void sheet(const char *name, const long *g, int sets, int cols, int rows, double pw) {
  const char *code = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; printf("  %s: [", name);
  for (int k = 0; k < sets; k++) { const long *p = g + (long)k * cols * rows; long top = 1; for (int i = 0; i < cols * rows; i++) if (p[i] > top) top = p[i];
    printf("%s\n    '", k ? "," : ""); for (int i = 0; i < cols * rows; i++) { int d = (int)ceil(63 * pow((double)p[i] / top, pw)); putchar(code[d > 63 ? 63 : d]); } printf("'"); }
  printf("\n  ]");
}
int main(int argc, char **argv) {
  if (argc > 1) {
    Pair *f = malloc(sizeof *f); Fall *s = malloc(sizeof *s);
    for (int i = 1; i < argc; i++) { make(atol(argv[i]), f); mend(f); fall(atol(argv[i]), f, s); double *e = s->x[s->n - 1];
      printf("%s %d %.12g %.12g %.12g %.12g %.12g %.12g %.12g %.12g %.12g %.12g %.12g %.12g %.12g\n", argv[i], s->n, s->start, s->rTouch, s->rHole, s->drift, s->toEdge, s->lost, s->speed, s->pull, s->wave, s->last, e[0], e[1], e[2]); }
    return 0;
  }
  enum { V = 9 }; unsigned char *in = malloc(TOTAL); float *v[V]; for (int i = 0; i < V; i++) v[i] = malloc(4L * TOTAL); long count[4] = {0}, failed = 0, turned = 0;
  static double cyc[4097]; for (int i = 0; i <= 4096; i++) { double lo = 0, hi = PI, m; for (int j = 0; j < 50; j++) { m = (lo + hi) / 2; if (m + sin(m) > PI * i / 4096) hi = m; else lo = m; } cyc[i] = (1 + cos(lo)) / 2; }   /* shape of a fall from rest, for the distance map only */
  #pragma omp parallel
  { Pair *f = malloc(sizeof *f); Fall *s = malloc(sizeof *s); long (*dm)[ROWS] = calloc(5 * C1, sizeof *dm), (*pm)[SY] = calloc(5 * SX, sizeof *pm);
    #pragma omp for schedule(dynamic, 1024) reduction(+ : count, failed, turned)
    for (long n = 0; n < TOTAL; n++) {
      make(n, f); mend(f); fall(n, f, s); int g = f->group, i, j, ok = s->caught;
      if (ok) { ok = isfinite(s->toEdge) && s->rHole < s->rTouch && s->rHole > 300 && s->rTouch < s->at && s->toEdge > 1; for (i = 1; i < s->n; i++) if (!(s->r[i] < s->r[i - 1])) ok = 0; }
      if (!ok) { failed++; in[n] = 0; continue; }
      count[g]++; in[n] = 1 << g | 16;
      v[0][n] = s->start; v[1][n] = s->drift; v[2][n] = s->rTouch; v[3][n] = s->speed * LIGHT; v[4][n] = s->toEdge; v[5][n] = s->pull; v[6][n] = s->wave; v[7][n] = s->lost; v[8][n] = (s->last - s->cross) * s->unit / LIGHT * 1e6;
      double T = PI / 2 * sqrt(s->start * s->start * s->start / (2 * f->M)) / LIGHT;
      for (int was = -1, i = C1 - 1; i >= 0; i--) { double y = i * 20.0 / T * 4096; j = (int)fmin(4095, y); y = s->start * (cyc[j] + (y - j) * (cyc[j + 1] - cyc[j])); j = (int)fmin(ROWS - 1, y / TOPD * ROWS); for (int e = was < 0 ? j : was; e <= j; e++) { dm[g * C1 + i][e]++; dm[4 * C1 + i][e]++; } was = j; }   /* and every height passed on the way to the next column */
      /* the plan from above the hole, every path turned to come in from the left */
      double c = -cos(s->lon), d = -sin(s->lon), px = 0, py = 0; int was = -1;
      for (i = 0; i < s->n; i++) {
        double X = (c * s->x[i][0] + d * s->x[i][1]) * s->unit, Y = (c * s->x[i][1] - d * s->x[i][0]) * s->unit;
        if (i && X > -LEFT - 12) { int m = 1 + (int)(hypot(X - px, Y - py) / (CELL * 0.5)); for (j = 1; j <= m; j++) { double w = (double)j / m, qx = px + w * (X - px), qy = py + w * (Y - py); int cx = (int)floor((qx + LEFT) / CELL), cy = (int)floor(qy / CELL + SY / 2); if (cx < 0 || cx >= SX || cy < 0 || cy >= SY || cx * SY + cy == was) continue; was = cx * SY + cy; pm[g * SX + cx][cy]++; pm[4 * SX + cx][cy]++; } }
        px = X; py = Y;
      }
      if (atan2(py, px) != 0) { double ang = 0; for (i = 1; i < s->n; i++) ang += atan2(s->x[i - 1][0] * s->x[i][1] - s->x[i - 1][1] * s->x[i][0], s->x[i - 1][0] * s->x[i][0] + s->x[i - 1][1] * s->x[i][1]); if (ang > 0) turned++; }
    }
    #pragma omp critical
    { for (int i = 0; i < 5 * C1; i++) for (int j = 0; j < ROWS; j++) dist[i][j] += dm[i][j]; for (int i = 0; i < 5 * SX; i++) for (int j = 0; j < SY; j++) plan[i][j] += pm[i][j]; } }
  static char text[V * 5][120];
  #pragma omp parallel for schedule(dynamic, 1)
  for (int i = 0; i < V * 5; i++) five(v[i / 5], in, i % 5, text[i]);
  const char *name[V] = {"start", "drift", "see", "speed", "left", "pull", "wave", "lost", "inside"};
  printf("/* Made by simulate.c: %d astronauts of 300 kg, merged. Lists of five are lowest, 5%%, middle, 95%%, highest, for the four groups of stars and then all.\n   start: km from the pair at minute 0. drift: sideways, m/s at minute 0. see, speed, pull, wave: km away, km/s, newtons of stretch and mm of ripple when contact comes into view.\n   left: ms on the astronaut's watch from then to the horizon. lost: ms the watch has fallen behind. inside: millionths of a second from the horizon to where the sums stop.\n   dist: every 20 s to minute 52, by distance, 0 to %.0f km. plan: the plunge from above the hole, %d by %d cells of %.2f km, %.0f km to the left of the middle. */\nwindow.FALLEN = {\n", TOTAL, TOPD, SX, SY, CELL, LEFT);
  printf("  total: %d, failed: %ld, turned: %ld, rows: %d, far: %.0f, wide: %d, high: %d, cell: %.2f, left_km: %.0f,\n  count: [%ld, %ld, %ld, %ld],\n", TOTAL, failed, turned, ROWS, TOPD, SX, SY, CELL, LEFT, count[0], count[1], count[2], count[3]);
  for (int i = 0; i < V; i++) { printf("  %s: [", name[i]); for (int k = 0; k < 5; k++) printf("%s%s", k ? ", " : "", text[i * 5 + k]); printf("],\n"); }
  sheet("dist", dist[4 * C1], 1, C1, ROWS, 0.4); printf(",\n"); sheet("plan", plan[0], 5, SX, SY, 0.4); printf("\n};\n");
  return 0;
}
