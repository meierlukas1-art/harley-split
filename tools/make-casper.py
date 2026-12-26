# Erzeugt casper/index.html aus index.html (gleicher Plan, eigener Name, eigener Speicher, Hintergrundfoto).
import pathlib
root=pathlib.Path(__file__).resolve().parent.parent
s=(root/"index.html").read_text()
def rep(a,b):
    global s
    assert a in s,a; s=s.replace(a,b)
rep('<span class="av" aria-hidden="true">L</span><div><b>Hallo Lukas!</b>','<span class="av" aria-hidden="true">C</span><div><b>Hallo Casper!</b>')
rep('<img src="anim/','<img src="/anim/')
rep('const KEY="harley-split-v1";','const KEY="harley-split-kaspar-v1";')
rep('</style>','body{background:transparent}body::before{content:"";position:fixed;inset:0;z-index:-1;background:linear-gradient(rgba(20,20,20,.55),rgba(20,20,20,.7)),url(/casper/plan.jpg) center/cover no-repeat #141414}\n</style>')
rep('const GOAL={on:true,','const GOAL={on:false,')
(root/"casper"/"index.html").write_text(s)
