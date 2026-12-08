# Erzeugt valentin/index.html (Couch-Split) aus casper/couch/index.html.
import pathlib
root=pathlib.Path(__file__).resolve().parent.parent
s=(root/"casper"/"couch"/"index.html").read_text()
for a,b in [('aria-hidden="true">C</span><div><b>Hallo Casper!</b>','aria-hidden="true">V</span><div><b>Hallo Valentin!</b>'),
            ('Caspers 7-Tage-Couch-Split','Valentins 7-Tage-Couch-Split'),('url(/casper/bg.jpg) center 30%','url(/valentin/bg.jpg) center 20%'),
            ('const KEY="casper-couch-v1";','const KEY="valentin-couch-v1";')]:
    assert a in s,a; s=s.replace(a,b)
(root/"valentin").mkdir(exist_ok=True); (root/"valentin"/"index.html").write_text(s)
