for v in w t; do for s in lighthouse coast harbour islands bridge valley library fields observatory lake fountain terraces capital capitalday capitalnight tower; do
o=$PWD/full/$s-$v.png; [ -f $PWD/full/$s-$v.npy ] && continue
if [ $v = w ]; then z="1600 900"; else z="800 1422"; fi
if [ $s = lake ]; then timeout 900 v3.13/bin/python lake.py $z 20 $o $v; else timeout 900 v3.13/bin/python go.py $s $z 20 $v $o; fi 2>&1 | grep -E "Error:|done"
done; done; echo ALL
