from pathlib import Path
p=Path("src")
html=(p/"index.template.html").read_text()
for key,file in [("/*__CSS__*/","style.css"),("/*__DATA__*/","default-data.js"),("/*__CORE__*/","core.js"),("/*__APP__*/","app.js")]:
    html=html.replace(key,(p/file).read_text())
Path("index.html").write_text(html)
print("Built index.html")
