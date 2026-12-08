# Erzeugt casper/couch/index.html (Spass-Version "Couch-Split") aus casper/index.html.
import pathlib,re,json
root=pathlib.Path(__file__).resolve().parent.parent
s=(root/"casper"/"index.html").read_text()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
def sub(pat,b):
    global s
    s,k=re.subn(pat,lambda m:b,s,flags=re.S); assert k==1,pat
E=lambda *x:list(x)
D=[
 {"k":"push","t":"Snack Day A","n":"Tag 1","src":"Aus „Was im Schrank war“","ex":[E("Chips essen","Kiefer",3),E("Zum Kühlschrank laufen","Cardio",2),E("Zocken","Daumen",3),E("Cola exen","Hals",2)]},
 {"k":"pull","t":"Couch Day","n":"Tag 2","src":"Aus „Sofa, Folge 1–12“","ex":[E("Fernbedienung suchen","Rücken",2),E("Serie bingen","Augen",3),E("Auf der Couch umdrehen","Core",2),E("Pizza bestellen","Zeigefinger",1)]},
 {"k":"legs","t":"Gaming Day","n":"Tag 3","src":"Aus „Nur noch eine Runde“","ex":[E("Zocken bis 4 Uhr","Daumen",3),E("Rage-Quit","Nerven",1),E("Energy-Curls","Bizeps",2),E("Chips essen","Kiefer",2)]},
 {"k":"rest","t":"Ruhetag vom Ruhen","n":"Tag 4","src":"Aus „Heute mal nichts“","rest":True},
 {"k":"push","t":"Snack Day B","n":"Tag 5","src":"Aus „Kühlschrank leer“","ex":[E("Kühlschrank auf und wieder zu","Schulter",3),E("Tiefkühlpizza in den Ofen","Geduld",1),E("Chips essen","Kiefer",3),E("Krümel vom Pulli wischen","Unterarm",2)]},
 {"k":"pull","t":"Schlaf Day","n":"Tag 6","src":"Aus „5 Minuten noch“","ex":[E("Snooze drücken","Zeigefinger",3),E("Mittagsschlaf","Ganzkörper",2),E("Zocken","Daumen",2)]},
 {"k":"legs","t":"Cheat Day","n":"Tag 7","src":"Jeder Tag ist Cheat Day","ex":[E("Döner holen","Beine (leider)",1),E("Zum Kühlschrank laufen","Cardio",3),E("Chips essen","Kiefer",3),E("Zocken","Daumen",3)]},
]
for d in D:
    if d.get("rest"): continue
    m={}
    for e in d["ex"]: m[e[1]]=m.get(e[1],0)+1
    d["mus"]=[[k,v] for k,v in m.items()]
H={
 "Chips essen":["","Tüte oben aufreißen, nie seitlich.","Immer zwei auf einmal, für die Gains.","Finger ablecken zählt als Cooldown."],
 "Zum Kühlschrank laufen":["","Tür auf, 30 Sekunden reinstarren.","Nichts finden, Tür zu.","Nach 10 Minuten wiederholen, vielleicht ist was Neues drin."],
 "Zocken":["","Controller fest greifen, Daumen warm machen.","Pausen nur zum Laden.","„Letzte Runde“ zählt nie als letzte Runde."],
 "Zocken bis 4 Uhr":["","Wecker ignorieren.","Bildschirmhelligkeit auf 100 %.","Um 3:59 noch eine Runde starten."],
 "Cola exen":["","Flasche ansetzen, Kopf in den Nacken.","Nicht absetzen.","Rülpsen ist der Cooldown."],
 "Energy-Curls":["","Dose in die Hand, Ellbogen am Körper.","Zum Mund curlen, Schluck, absenken.","10 Wiederholungen pro Dose."],
 "Fernbedienung suchen":["","Zuerst zwischen den Kissen.","Dann unterm Sofa.","Am Ende lag sie in deiner Hand."],
 "Serie bingen":["","„Weiter ansehen?“ immer mit Ja bestätigen.","Intro überspringen spart Energie.","Nicht aufstehen."],
 "Mittagsschlaf":["","Handy weglegen, Augen zu.","„Nur 20 Minuten“ sagen.","Nach 3 Stunden aufwachen."],
}
ALT={
 "Chips essen":[["Erdnussflips","","Gleiche Bewegung, mehr Krümel."],["Nachos mit Käsedip","","Dip zählt als Zusatzgewicht."]],
 "Zum Kühlschrank laufen":[["Mama rufen, dass sie was bringt","","Spart Kalorien, kostet Nerven."],["Lieferando öffnen","","Cardio auf Daumenebene."]],
 "Zocken":[["Handy zocken auf dem Klo","","Für unterwegs. Beine schlafen ein."],["Anderen beim Zocken zuschauen","","Aktive Erholung."]],
 "Cola exen":[["Energy exen","","Mehr Koffein, gleicher Rülpser."],["Eistee exen","","Für Anfänger."]],
 "Pizza bestellen":[["Döner bestellen","","Gleiche Muskelgruppe."]],
}
rep('<title>Harley 6-Tage-Split</title>','<title>Caspers 7-Tage-Couch-Split</title>')
rep('<small>Harley Spanns 6-Tage-Split</small>','<small>Caspers 7-Tage-Couch-Split</small>')
sub(r'<p class="intro">.*?</p>','<p class="intro">Snacks, Couch, Gaming, Ruhetag vom Ruhen, dann Snack Day B, Schlaf Day, Cheat Day. Wenige Sätze, jeder bis zum Sofa.</p>')
rep('<span class="chip">Meist 2 × 10</span>','<span class="chip">Meist 3 × 10 Chips</span>')
rep('<span class="chip">Jeder Satz bis Versagen</span>','<span class="chip">Jeder Satz bis zur Couch</span>')
rep('<span class="chip">7 Übungen pro Tag</span>','<span class="chip">3–4 Übungen pro Tag</span>')
sub(r'<p class="note">.*?</p>','<p class="note">Wissenschaftlich nicht geprüft. Nebenwirkungen: Krümel im Bett, eckige Augen. Haken und Verlauf bleiben in diesem Browser gespeichert.</p>')
sub(r'const D=\[.*?\n\];\n','const D='+json.dumps(D,ensure_ascii=False)+';\n')
sub(r'const H=\{.*?\};\n','const H='+json.dumps(H,ensure_ascii=False)+';\n')
sub(r'const ALT=\{.*?\};\n','const ALT='+json.dumps(ALT,ensure_ascii=False)+';\n')
sub(r'const ANIM=\{.*?\};\n','const ANIM={};\n')
rep('const KEY="harley-split-kaspar-v1";','const KEY="casper-couch-v1";')
# "So geht's" auch ohne Video
rep('const how=vid?','const how=(vid||tips.length)?')
rep('<div class="yt" data-y="${esc(vid)}"></div>','${vid?`<div class="yt" data-y="${esc(vid)}"></div>`:""}')
sub(r'<a class="vid" href="\$\{yt\(vid\)\}".*?Auf YouTube öffnen</a>','${vid?`<a class="vid" href="${yt(vid)}" target="_blank" rel="noopener">Auf YouTube öffnen</a>`:""}')
rep('Gerät belegt oder nicht da? Nimm eine Variante, die fast das Gleiche trainiert.','Keine Chips mehr da? Nimm eine Variante, die fast genauso faul ist.')
sub(r'<div class="rest-box">.*?</div>','<div class="rest-box">Heute auch kein Zocken und keine Snacks. Einfach liegen. Atmen zählt als Satz.</div>')
sub(r'<h3>Warum ein Ruhetag\?</h3><p([^>]*)>.*?</p>','<h3>Warum ein Ruhetag?</h3><p style="margin:0;font-size:15px">Nach drei harten Tagen auf der Couch braucht der Körper Erholung von der Erholung.</p>')
rep('<li>10 Wiederholungen, jeder Satz bis zum Versagen</li><li>Die Zahlen oben zeigt er so im Split-Video</li>','<li>10 Wiederholungen, jeder Satz bis zum Sofa</li><li>Pause zwischen den Sätzen: so lange du willst</li>')
rep('Übungen pro Muskel','Übungen pro Muskel (ungefähr)')
rep('placeholder="z. B. 30 kg"','placeholder="z. B. 2 Tüten"')
rep('>Gewicht <input','>Menge <input')
rep('url(/casper/plan.jpg) center','url(/casper/bg.jpg) center 30%')
out=root/"casper"/"couch"; out.mkdir(exist_ok=True)
(out/"index.html").write_text(s)
