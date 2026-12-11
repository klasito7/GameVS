import urllib.request, re, json, os, sys
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
os.makedirs("out",exist_ok=True)
def get(u,h=None):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":UA,"Accept-Language":"es-AR,es;q=0.9",**(h or {})}),timeout=30)
        return r.status, r.read().decode("utf-8","ignore")
    except Exception as e:
        return str(e), ""
pruebas={
 "blog_latam":"https://blog.latam.playstation.com/feed/",
 "blog_en":"https://blog.playstation.com/feed/",
 "store_busca":"https://store.playstation.com/es-ar/search/red%20dead%20redemption%202",
 "store_deals":"https://store.playstation.com/es-ar/pages/deals",
 "store_browse":"https://store.playstation.com/es-ar/pages/browse",
 "dolar_oficial":"https://dolarapi.com/v1/dolares/oficial",
 "dolar_tarjeta":"https://dolarapi.com/v1/dolares/tarjeta",
 "psprices":"https://psprices.com/region-ar/games/?platform=PS4",
 "platprices":"https://platprices.com/store/argentina/",
}
res={}
for k,u in pruebas.items():
    st,t=get(u); res[k]={"status":st,"largo":len(t)}
    open(f"out/{k}.txt","w").write(t[:400000])
    if k.startswith("blog"):
        res[k]["titulos"]=re.findall(r"<title>(.*?)</title>",t)[:25]
    if k.startswith("store"):
        res[k]["precios"]=re.findall(r'"(?:basePrice|discountedPrice|discountText)":"[^"]*"',t)[:30]
        res[k]["nombres"]=re.findall(r'"name":"([^"]{3,80})"',t)[:30]
        res[k]["categorias"]=list(dict.fromkeys(re.findall(r'/es-ar/category/([0-9a-f-]{36})',t)))[:30]
        res[k]["scripts_json"]=len(re.findall(r'type="application/json"',t))
    if k.startswith("dolar"): res[k]["texto"]=t[:300]
    if k.startswith("p"): res[k]["muestra"]=re.sub(r"\s+"," ",re.sub(r"<[^>]+>"," ",t))[:1500]
json.dump(res,open("out/resumen.json","w"),ensure_ascii=False,indent=1)
print(json.dumps(res,ensure_ascii=False,indent=1)[:3000])
