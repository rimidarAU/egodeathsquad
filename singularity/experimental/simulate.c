/* Runs all ten million falls and merges them. See inner.js for the equations; the two must stay in step.
   Build and run:  gcc -O3 -march=native -ffp-contract=off -fopenmp simulate.c -o simulate -lm && ./simulate > merged.js
   With numbers as arguments it prints those falls instead, to compare with inner.js.
   With "check from to" it repeats those falls with a table twice as fine and reports the largest differences.
   "edge from to" does the same for the hardest falls only: those that barely miss the fork, or nearly hover on the way in. */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define TOTAL 10000000
#define SUN 4.925490947e-6
#define PLANCK 5.391e-44
#define SLOW 2700.0
#define C 5.5
#define MAXN 3000
#define C1 136       /* one every 20 seconds to minute 45 */
#define C2 81        /* minute 45 to the end */
#define ROWS 90
static double STOP;
typedef struct { int kind, bright, tries, N; double a, q, rp, rm, D, L, J, Q, K, um, phase, top, Pm, span, lv, unit, mass, cross, y[3][MAXN + 1], d[3][MAXN + 1]; } Fall;  /* y: m, proper time, advanced time */
typedef struct { double s, w0, left, v; } State;

static double hash(uint32_t n, uint32_t k) {
  uint32_t h = (n ^ ((k + 1) * 0x9e3779b9u)) * 0x85ebca6bu;
  h = (h ^ (h >> 13)) * 0xc2b2ae35u; h = (h ^ (h >> 16)) * 0x27d4eb2fu;
  return (h ^ (h >> 15)) / 4294967296.0;
}
static inline double P(const Fall *f, double r) { return r * r + f->a * f->a - f->a * f->L; }
static inline double RS(const Fall *f, double s) { double r = f->rm + s, p = P(f, r); return p * p - s * (s - f->D) * (r * r + f->K); }
static inline double w0(const Fall *f, double s) { double r = f->rm + s, p = P(f, r), R = sqrt(RS(f, s)); return p > 0 ? (r * r + f->K) / (p + R) : (p - R) / (s * (s - f->D)); }
static inline double p6(double x) { double c = x * x * x; return c * c; }
static inline double fast(const Fall *f, double x) { double j = p6(x); return 7 * f->span * j / sqrt(RS(f, f->span * j * x)); }
static inline void slope(const Fall *f, double x, double m, double *o) {
  if (x == 0) { o[0] = o[1] = o[2] = 0; return; }
  double j6 = p6(x), s = f->span * j6 * x, r = f->rm + s, g = 7 * f->span * j6 / sqrt(RS(f, s)), u = f->um * sin(f->phase - f->J * m), a2 = f->a * f->a;
  o[0] = g; o[1] = g * (r * r + a2 * u * u); o[2] = g * (f->a * f->L - a2 * (1 - u * u) + (r * r + a2) * w0(f, s)) - 7 * f->lv / x;
}
static inline double cubic(const Fall *f, int k, int i, double x) {
  const double *y = f->y[k], *d = f->d[k]; double c = y[i + 1] - y[i], a = d[i] / f->N, b = d[i + 1] / f->N;
  return y[i] + x * (a + x * (3 * c - 2 * a - b + x * (a + b - 2 * c)));
}
static double at(const Fall *f, int k, double s) { double X = pow(s / f->span, 1.0 / 7) * f->N; int i = (int)X; if (i > f->N - 1) i = f->N - 1; return cubic(f, k, i, X - i); }
/* nothing turns the faller back on the way in: exact, as in inner.js */
static int gets_in(const Fall *f) {
  double g = f->a * f->a - f->a * f->L, e = f->a * f->a + f->q * f->q, B = 2 * g - f->K - e, C1_ = 2 * f->K, G = g * g - e * f->K, d = B * B - 6 * C1_;
  if (f->rp * f->rp + g <= 0) return 0;
  double r = d > 0 ? (sqrt(d) - B) / 6 : 0;
  return r <= f->rp || ((2 * r + B) * r + C1_) * r + G > 0;
}
static void make(uint32_t n, Fall *f, int N) {
  double u = hash(n, 0); int i, k, c; f->N = N; f->kind = u < 0.5 ? 0 : u < 0.7 ? 1 : 2; f->a = f->q = 0;
  if (f->kind == 0) f->a = 0.3 + 0.67 * hash(n, 1);
  if (f->kind == 1) f->q = 0.3 + 0.67 * hash(n, 1);
  if (f->kind == 2) { f->a = 0.3 + 0.6 * hash(n, 1); f->q = sqrt(0.94 - f->a * f->a) * (0.3 + 0.7 * hash(n, 2)); }
  double d = sqrt(1 - f->a * f->a - f->q * f->q); f->rp = 1 + d; f->rm = (f->a * f->a + f->q * f->q) / (1 + d); f->D = 2 * d;
  for (k = 0; k < 400; k++) {
    double J = 5 * sqrt(hash(n, 10 + 3 * k)), chi = 2 * M_PI * hash(n, 11 + 3 * k), c0 = 2 * hash(n, 12 + 3 * k) - 1;
    f->L = J * sqrt(1 - c0 * c0) * cos(chi); f->J = J; f->Q = J * J - f->L * f->L; f->K = f->Q + (f->L - f->a) * (f->L - f->a);
    if (gets_in(f)) break;
  }
  f->tries = k + 1; f->um = sqrt(f->Q) / f->J; f->phase = 2 * M_PI * hash(n, 3);
  f->top = f->rp + (0.1 + 0.4 * hash(n, 6)) * f->D; f->Pm = P(f, f->rm); f->bright = f->Pm < 0; f->span = f->top - f->rm;
  f->lv = f->bright ? 2 * (f->rm * f->rm + f->a * f->a) / f->D : 0;
  double h = 1.0 / N, y[3] = {0, 0, 0}, A[3], B[3], E[3]; slope(f, 0, 0, A);
  for (c = 0; c < 3; c++) f->y[c][0] = f->d[c][0] = 0;
  for (i = 0; i < N; i++) {
    double x = i * h, gm = fast(f, x + h / 2), g1 = fast(f, x + h);
    slope(f, x + h / 2, y[0] + h / 24 * (5 * A[0] + 8 * gm - g1), B); slope(f, x + h, y[0] + h / 6 * (A[0] + 4 * gm + g1), E);
    for (c = 0; c < 3; c++) { y[c] += h / 6 * (A[c] + 4 * B[c] + E[c]); f->y[c][i + 1] = y[c]; f->d[c][i + 1] = A[c] = E[c]; }
  }
  f->unit = (SLOW + C) / y[1]; f->mass = f->unit / SUN; f->cross = SLOW + C - at(f, 1, f->D) * f->unit;
}
static State state(const Fall *f, double sec) {
  State e; double T, s, l; int lo = 0, hi = f->N, k;
  e.left = sec < SLOW ? SLOW + C - sec : C * exp(-(fmin(sec, STOP) - SLOW) / C); T = e.left / f->unit;
  if (T < f->y[1][10]) {
    double R0 = sqrt(RS(f, 0)), u0 = f->um * sin(f->phase), w = T / (f->rm * f->rm + f->a * f->a * u0 * u0), beta = 4 * f->rm * f->Pm + f->D * (f->rm * f->rm + f->K); s = w * (R0 + beta * w / 4);
  } else {
    while (hi - lo > 1) { k = (lo + hi) >> 1; if (f->y[1][k] <= T) lo = k; else hi = k; }
    double a = 0, b = 1, m = 0; for (k = 0; k < 40; k++) { m = (a + b) / 2; if (cubic(f, 1, lo, m) < T) a = m; else b = m; }
    m = (lo + m) / f->N; s = f->span * p6(m) * m;
  }
  l = log(fmax(s, 1e-300) / f->span); e.s = s; e.w0 = w0(f, s); e.v = at(f, 2, s) + f->lv * l; return e;
}
static double outside(const Fall *f, const State *e) { return (at(f, 2, f->span) - e->v) * f->unit; }

static int cmp(const void *a, const void *b) { double x = *(double *)a, y = *(double *)b; return (x > y) - (x < y); }
static void five(const char *name, double *a, long n) {
  double p[5] = {0, 0.05, 0.5, 0.95, 1}; qsort(a, n, sizeof *a, cmp);
  printf("%s[", name); for (int i = 0; i < 5; i++) printf("%s%.5g", i ? ", " : "", a[(long)(p[i] * (n - 1) + 0.5)]); printf("]");
}
static void grids(const char *name, long (*g)[ROWS], int cols) {
  const char *code = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  printf("  %s: [", name);
  for (int k = 0; k < 4; k++) {
    printf("%s\n    '", k ? "," : "");
    for (int c = 0; c < cols; c++) { long t = 0, *b = g[k * cols + c]; for (int j = 0; j < ROWS; j++) t += b[j]; for (int j = 0; j < ROWS; j++) putchar(code[(int)(63 * sqrt(fmin(1, ROWS / 10.0 * b[j] / (t ? t : 1))) + 0.5)]); }
    putchar('\'');
  }
  printf("\n  ]");
}
static long maps[4 * C1][ROWS], forks[4 * C2][ROWS];
int main(int argc, char **argv) {
  STOP = SLOW + C * log(C / PLANCK);
  if (argc == 4 && (!strcmp(argv[1], "check") || !strcmp(argv[1], "edge"))) {
    double mt = 0, mc = 0, mw = 0, mv = 0; long over = 0, tested = 0, from = atol(argv[2]), to = atol(argv[3]);
    #pragma omp parallel reduction(max : mt, mc, mw, mv) reduction(+ : over, tested)
    { Fall *f = malloc(sizeof *f), *g = malloc(sizeof *g);
      #pragma omp for schedule(dynamic, 256)
      for (long n = from; n < to; n++) {
        make(n, f, 1500); if (*argv[1] == 'e' && fabs(f->Pm) > 1e-3 && f->mass > 1.3e8) continue;
        make(n, g, 3000); tested++; State a = state(f, STOP), b = state(g, STOP);
        double t = fabs(f->mass / g->mass - 1), c = fabs(f->cross - g->cross), w = fabs(a.w0 / b.w0 - 1), v = fabs(outside(f, &a) / outside(g, &b) - 1);
        mt = fmax(mt, t); mc = fmax(mc, c); mw = fmax(mw, w); mv = fmax(mv, v); if (t > 1e-3 || c > 1 || w > 1e-3 || v > 1e-3 || t != t || w != w || v != v) { over++; 
          #pragma omp critical
          fprintf(stderr, "fall %ld: mass %.1e cross %.1e s shift %.1e outside %.1e Pm %.1e\n", n, t, c, w, v, f->Pm); } } }
    printf("%ld falls. Largest differences: mass %.1e, crossing %.1e s, shift %.1e, outside time %.1e; falls off by over 1 in 1000: %ld\n", tested, mt, mc, mw, mv, over); return 0;
  }
  if (argc > 1) {
    Fall *f = malloc(sizeof *f);
    for (int i = 1; i < argc; i++) { make(atol(argv[i]), f, 1500); State a = state(f, 1500), b = state(f, 2800), e = state(f, STOP); printf("%s %d %d %.12g %.12g %.12g %.12g %.12g %.12g\n", argv[i], f->kind, f->bright, f->mass, f->cross, a.s, b.w0, e.w0, outside(f, &e)); }
    return 0;
  }
  long count[3] = {0}, bright[3] = {0}, failed = 0;
  double *cross = malloc(8L * TOTAL), *mass = malloc(8L * TOTAL), *days = malloc(8L * TOTAL), *end = malloc(8L * TOTAL), *pl = malloc(8L * TOTAL); signed char *kind = malloc(TOTAL);
  #pragma omp parallel
  { Fall *f = malloc(sizeof *f); long (*mp)[ROWS] = calloc(4 * C1, sizeof *mp), (*fk)[ROWS] = calloc(4 * C2, sizeof *fk);
    #pragma omp for schedule(dynamic, 1024) reduction(+ : count, bright, failed)
    for (long n = 0; n < TOTAL; n++) {
      make(n, f, 1500); int i, b1[C1], b2[C2], ok = f->tries < 400 && f->cross > 0 && f->cross < SLOW && f->mass > 0; double last = 1e300; State e;
      for (i = 0; i < C1; i++) { e = state(f, i * 20.0); if (!(e.s < last && e.s > 0)) ok = 0; last = e.s; b1[i] = (int)fmax(0, fmin(ROWS - 1, e.s / f->D / 1.5 * ROWS)); }
      for (i = 0; i < C2; i++) { e = state(f, SLOW + (STOP - SLOW) * i / (C2 - 1)); if (!(e.s <= last && e.w0 > 0 && isfinite(e.w0) && isfinite(e.v))) ok = 0; last = e.s; b2[i] = (int)fmax(0, fmin(ROWS - 1, (log10(e.w0) + 2) / 50 * ROWS)); }
      if (fabs(state(f, f->cross).s / f->D - 1) > 1e-6) ok = 0;
      if (!ok) { failed++; kind[n] = -1;
        #pragma omp critical
        fprintf(stderr, "failed %ld kind %d Pm %g mass %g cross %g\n", n, f->kind, f->Pm, f->mass, f->cross);
        continue; }
      kind[n] = f->kind + 4 * f->bright; count[f->kind]++; bright[f->kind] += f->bright; cross[n] = f->cross; mass[n] = f->mass; end[n] = e.w0;
      for (i = 0; i < C1; i++) { mp[f->kind * C1 + i][b1[i]]++; mp[3 * C1 + i][b1[i]]++; }
      for (i = 0; i < C2; i++) { fk[f->kind * C2 + i][b2[i]]++; fk[3 * C2 + i][b2[i]]++; }
      if (f->bright) { days[n] = outside(f, &e) / 86400; double lo = SLOW, hi = STOP; while (hi - lo > 0.01) { double m = (lo + hi) / 2; if (state(f, m).w0 * 6.34e-4 < 1.22e28) lo = m; else hi = m; } pl[n] = lo; }
    }
    #pragma omp critical
    { for (int i = 0; i < 4 * C1; i++) for (int j = 0; j < ROWS; j++) maps[i][j] += mp[i][j]; for (int i = 0; i < 4 * C2; i++) for (int j = 0; j < ROWS; j++) forks[i][j] += fk[i][j]; } }
  double *t = malloc(8L * TOTAL); long m, n;
  printf("/* Made by simulate.c: %d falls, merged. Lists of five are lowest, 5%%, middle, 95%%, highest.\n   maps: every 20 s to minute 45, by height above the inner horizon. forks: minute 45 to the end, by outside light shift, 10^-2 to 10^48. */\nwindow.MERGED = {\n", TOTAL);
  printf("  total: %d, failed: %ld, rows: %d,\n  count: [%ld, %ld, %ld], bright: [%ld, %ld, %ld],\n  cross: [", TOTAL, failed, ROWS, count[0], count[1], count[2], bright[0], bright[1], bright[2]);
  for (int k = 0; k < 4; k++) { for (m = n = 0; n < TOTAL; n++) if (kind[n] >= 0 && (k == 3 || kind[n] % 4 == k)) t[m++] = cross[n]; five(k ? ", " : "", t, m); }
  #define PART(name, arr, cond) for (m = n = 0; n < TOTAL; n++) if (kind[n] >= 0 && (cond)) t[m++] = arr[n]; five(name, t, m);
  PART("],\n  mass: ", mass, 1) PART(",\n  brightDays: ", days, kind[n] >= 4) PART(",\n  brightShift: ", end, kind[n] >= 4) PART(",\n  planck: ", pl, kind[n] >= 4) PART(",\n  stillShift: ", end, kind[n] < 4)
  printf(",\n"); grids("maps", maps, C1); printf(",\n"); grids("forks", forks, C2); printf("\n};\n");
  return 0;
}
