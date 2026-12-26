/* When light from the whole sky turns deadly for each fall, and when that light's own gravity takes over (an estimate made for a round hole).
   See burn() in inner.js for the equations; the two must stay in step.
   gcc -O3 -march=native -ffp-contract=off -fopenmp light.c -o light -lm && ./light 1000000        (how many falls, spread evenly over the ten million) */
#define main sim_main
#include "simulate.c"
#undef main
#define GLOW 1.2509e-5      /* W/m^2: the afterglow of the Big Bang */
#define SCORCH 3.5e5        /* J/m^2: a deep burn */
static double dd(const Fall *f, double r) { return (r - f->rp) * (r - f->rm); }
static double edgeL(const Fall *f, double r) { return (r * r + f->a * f->a - 2 * r * dd(f, r) / (r - 1)) / f->a; }
static double edgeX2(const Fall *f, double r, double sn) { double Y = edgeL(f, r) / sn - f->a * sn; return 4 * r * r * dd(f, r) / ((r - 1) * (r - 1)) - Y * Y; }
static int up(const Fall *f, double r) { return f->rm * f->rm + f->a * f->a - f->a * edgeL(f, r) < 0; }
/* I for the light that leans to the still side (0) or to the bright side (1) */
static double lean(const Fall *f, int bright) {
  if (!f->a) return 0;
  double u = f->um * sin(f->phase), sn = sqrt(1 - u * u), best = 0, mid = 0, A = f->rp * (1 + 1e-12), B = 4.2, sum = 0, a, b, lo, hi, cut; int i, n = 200;
  for (i = 1; i < 400; i++) { double r = A + (B - A) * i / 400, x = edgeX2(f, r, sn); if (x > best) { best = x; mid = r; } }
  if (!best) return 0;
  for (a = mid, b = A, i = 0; i < 60; i++) { double m = (a + b) / 2; if (edgeX2(f, m, sn) > 0) a = m; else b = m; } lo = a;
  for (a = mid, b = B, i = 0; i < 60; i++) { double m = (a + b) / 2; if (edgeX2(f, m, sn) > 0) a = m; else b = m; } hi = a;
  if (!up(f, lo)) cut = lo; else if (up(f, hi)) cut = hi; else { for (a = lo, b = hi, i = 0; i < 60; i++) { double m = (a + b) / 2; if (up(f, m)) a = m; else b = m; } cut = a; }
  double from = bright ? lo : cut, to = bright ? cut : hi;
  if (to - from < 1e-14) return 0;
  for (i = 0; i < n; i++) {
    double t = M_PI * (i + 0.5) / n, q = (from + to) / 2 - (to - from) / 2 * cos(t), z = edgeX2(f, q, sn);
    if (z > 0) sum += sqrt(z) * fabs(f->rm * f->rm + f->a * f->a - f->a * edgeL(f, q)) * fabs(dd(f, q) / ((q - 1) * (q - 1)) - q) * sin(t);
  }
  return sum * 2 * M_PI / n * (to - from) / (f->a * sn);
}
/* seconds left when the light turns deadly: it is the light leaning the other way that meets the faller head on */
static double burn(const Fall *f) { return GLOW * lean(f, !f->bright) / (M_PI * f->D * f->D) * f->unit * f->unit / SCORCH; }
/* seconds left when the two streams' own gravity matches the hole's: X^2 = m / (2 kappa r), time = X^2 / (2 kappa) */
static double takeover(const Fall *f) {
  double rho = 4.17e-14 * 8.262e-45 * pow(f->unit * 299792458., 2) * 8 * M_PI, S = f->rm * f->rm + f->a * f->a, kap = f->D / (2 * S);
  return rho * 2 * sqrt(lean(f, 0) * lean(f, 1)) / (4 * M_PI * S) / (4 * kap * kap * f->rm) * f->unit;
}
#ifndef NO_MAIN
int main(int argc, char **argv) {
  STOP = SLOW + C * log(C / PLANCK); long N = argc > 1 ? atol(argv[1]) : 1000000, spin = 0, lit = 0, last = 0; double *T = malloc(8 * N), *G = malloc(8 * N);
  #pragma omp parallel
  { Fall *f = malloc(sizeof *f);
    #pragma omp for schedule(dynamic, 500)
    for (long i = 0; i < N; i++) { make(i * (TOTAL / N), f, 1500); T[i] = f->a ? burn(f) : -1; G[i] = takeover(f); } }
  double *t = malloc(8 * N), *g = malloc(8 * N);
  for (long i = 0; i < N; i++) if (T[i] >= 0) { spin++; if (T[i] > 0) { t[lit] = T[i]; g[lit++] = G[i]; if (T[i] < 1e-3) last++; } }
  qsort(t, lit, 8, cmp); qsort(g, lit, 8, cmp);
  printf("falls %ld, into holes with spin %ld, light turns deadly in %ld (%.2f%% of those), in the last thousandth of a second in %ld\n", N, spin, lit, 100. * lit / spin, last);
  printf("seconds left when it does:         lowest %.3g, 5%% %.3g, middle %.3g, 95%% %.3g, highest %.3g\n", t[0], t[lit / 20], t[lit / 2], t[lit / 20 * 19], t[lit - 1]);
  printf("seconds left when gravity of light takes over:  5%% %.2g, middle %.2g, 95%% %.2g\n", g[lit / 20], g[lit / 2], g[lit / 20 * 19]);
  return 0;
}
#endif
