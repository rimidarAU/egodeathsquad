/* Runs all ten million falls and merges them. See physics.js for the equations; the two must stay in step.
   Build and run:  gcc -O3 -march=native -ffp-contract=off -fopenmp simulate.c -o simulate -lm && ./simulate > merged.js
   With numbers as arguments it prints those falls instead, to compare with physics.js. */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define TOTAL 10000000
#define FALL 3300.0
#define SUN 4.925490947e-6
#define STEPS 96
#define COLS 166     /* one every 20 seconds, 0 to 55 minutes */
#define ROWS 78      /* distance in horizon widths, 1/16 to 24, on a doubling scale */
#define SPAN 8.584962500721156   /* doublings from 1/16 to 24. The farthest start is about 21 */
#define TB 3300      /* seconds, for the horizon crossing */
typedef struct { int kind; double mass, a, q, c, rh, end, unit, T, dx, start, cross, r[STEPS + 1], t[STEPS + 1]; } Sim;

static double hash(uint32_t n, uint32_t k) {
  uint32_t h = (n ^ ((k + 1) * 0x9e3779b9u)) * 0x85ebca6bu;
  h = (h ^ (h >> 13)) * 0xc2b2ae35u; h = (h ^ (h >> 16)) * 0x27d4eb2fu;
  return (h ^ (h >> 15)) / 4294967296.0;
}
static inline double rate(const Sim *f, double r) {
  return (r * r + f->a * f->a * f->c * f->c) / (sqrt(2 * r - f->q * f->q) * sqrt(r * r + f->a * f->a));
}
static inline double g(const Sim *f, double y) { return y > 0 ? 2 * y * rate(f, f->end + y * y) : 0; }
static double left(const Sim *f, double r) {
  double x = sqrt(fmax(0, r - f->end)); int i = (int)(x / f->dx); if (i > STEPS - 1) i = STEPS - 1;
  double x0 = i * f->dx, h = x - x0;
  return f->t[i] + h / 6 * (g(f, x0) + 4 * g(f, x0 + h / 2) + g(f, x));
}
static double radius(const Sim *f, double sec) {
  double want = fmax(0, FALL - sec) / f->unit; int lo = 0, hi = STEPS;
  while (hi - lo > 1) { int m = (lo + hi) >> 1; if (f->t[m] <= want) lo = m; else hi = m; }
  double x = (lo + (want - f->t[lo]) / (f->t[hi] - f->t[lo])) * f->dx;
  for (int k = 0; k < 3 && x > 1e-9; k++) { double r = f->end + x * x; x = fmax(1e-9, x - (left(f, r) - want) / (2 * x * rate(f, r))); }
  return f->end + x * x;
}
static void make(uint32_t n, Sim *f) {
  double u = hash(n, 0); f->kind = u < 0.7 ? 0 : u < 0.9 ? 1 : 2; f->a = f->q = 0;
  f->mass = 1e7 * pow(15, hash(n, 1));
  if (f->kind == 1) f->a = 0.3 + 0.65 * hash(n, 2);
  if (f->kind == 2) { f->a = 0.3 + 0.5 * hash(n, 2); f->q = 0.2 + 0.3 * hash(n, 3); }
  f->c = (0.12 + 0.6 * hash(n, 4)) * (hash(n, 5) < 0.5 ? -1 : 1);
  double d = sqrt(1 - f->a * f->a - f->q * f->q);
  f->rh = 1 + d; f->end = f->kind ? 1 - d : 0; f->unit = f->mass * SUN; f->T = FALL / f->unit;
  double top = 2 * pow(0.75 * f->T, 2.0 / 3) + 3, t = 0, g0 = 0; f->dx = sqrt(top - f->end) / STEPS;
  f->r[0] = f->end; f->t[0] = 0;
  for (int i = 1; i <= STEPS; i++) {
    double x1 = i * f->dx, g1 = g(f, x1), gm = g(f, x1 - f->dx / 2);
    t += f->dx / 6 * (g0 + 4 * gm + g1); g0 = g1; f->r[i] = f->end + x1 * x1; f->t[i] = t;
  }
  f->start = radius(f, 0); f->cross = FALL - left(f, f->rh) * f->unit;
}
int main(int argc, char **argv) {
  if (argc > 1) {
    for (int i = 1; i < argc; i++) { Sim f; make(atoi(argv[i]), &f);
      printf("%d %d %.12g %.12g %.12g %.12g %.12g %.12g %.12g\n", atoi(argv[i]), f.kind, f.mass, f.a, f.q, f.c, f.start, f.cross, radius(&f, 1800)); }
    return 0;
  }
  static long count[3], grid[3][COLS][ROWS], cross[3][TB]; static double low[3] = {9e9, 9e9, 9e9}, high[3]; long bad = 0;
  #pragma omp parallel for schedule(static) reduction(+ : count, grid, cross, bad) reduction(min : low) reduction(max : high)
  for (int n = 0; n < TOTAL; n++) {
    Sim f; make(n, &f); int k = f.kind; count[k]++;
    if (f.t[STEPS] < f.T || !(f.cross > 0 && f.cross < FALL)) { bad++; continue; }
    cross[k][(int)f.cross]++; if (f.cross < low[k]) low[k] = f.cross; if (f.cross > high[k]) high[k] = f.cross;
    for (int m = 0; m < COLS; m++) {
      double y = (log2(radius(&f, m * 20.0) / f.rh) + 4) / SPAN * ROWS; if (y >= 0 && y < ROWS) grid[k][m][(int)y]++;   /* the last moments are off the bottom */
    }
  }
  static const char *D = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  printf("/* Made by simulate.c: %d falls, merged. Grids: 166 times, 20 seconds apart, by 78 steps of distance, 1/16 to 24 horizon widths, square root of the share, 0 to 63. */\n", TOTAL);
  printf("window.MERGED = {\n  total: %d, failed: %ld, cols: %d, rows: %d,\n  count: [%ld, %ld, %ld],\n", TOTAL, bad, COLS, ROWS, count[0], count[1], count[2]);
  printf("  cross: [");                          /* earliest, 5%%, middle, 95%%, latest horizon crossing, in seconds; last row is all of them */
  for (int k = 0; k < 4; k++) {
    long n = 0, c = 0, q[3]; int j = 0; double lo = 9e9, hi = 0;
    for (int i = 0; i < 3; i++) if (k == 3 || i == k) { n += count[i]; if (low[i] < lo) lo = low[i]; if (high[i] > hi) hi = high[i]; }
    for (int s = 0; s < TB; s++) { for (int i = 0; i < 3; i++) if (k == 3 || i == k) c += cross[i][s]; while (j < 3 && c >= n * (j == 0 ? .05 : j == 1 ? .5 : .95)) q[j++] = s; }
    printf("%s[%.0f, %ld, %ld, %ld, %.0f]", k ? ", " : "", lo, q[0], q[1], q[2], hi);
  }
  printf("],\n  grid: [\n");
  for (int k = 0; k < 4; k++) { printf("    '");
    for (int m = 0; m < COLS; m++) { long v[ROWS] = {0}, mx = 1; for (int b = 0; b < ROWS; b++) { for (int i = 0; i < 3; i++) if (k == 3 || i == k) v[b] += grid[i][m][b]; if (v[b] > mx) mx = v[b]; }
      for (int b = 0; b < ROWS; b++) putchar(D[(int)ceil(63 * sqrt((double)v[b] / mx))]); }
    printf("'%s\n", k < 3 ? "," : ""); }
  printf("  ]\n};\n"); return 0;
}
