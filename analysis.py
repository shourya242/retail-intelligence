"""Generate the dashboard's reproducible historical case study from UCI Online Retail."""
import argparse, json
from pathlib import Path
import pandas as pd

def summarize(df):
    date = pd.to_datetime(df["InvoiceDate"], errors="coerce")
    qty = pd.to_numeric(df["Quantity"], errors="coerce")
    price = pd.to_numeric(df["UnitPrice"], errors="coerce")
    cancelled = df["InvoiceNo"].astype(str).str.upper().str.startswith("C")
    valid = qty.notna() & price.gt(0)
    pos = valid & qty.gt(0) & ~cancelled
    credit = valid & (qty.lt(0) | cancelled)
    sales = df.loc[pos].copy()
    sales["value"] = (qty*price)[pos]
    sales["month"] = date[pos].dt.strftime("%Y-%m")
    monthly = sales.groupby("month")["value"].sum().round(2)
    countries = sales.groupby("Country")["value"].sum().sort_values(ascending=False).round(2)
    orders = sales.dropna(subset=["CustomerID"]).groupby("CustomerID")["InvoiceNo"].nunique()
    gross = float(sales.value.sum())
    credits = float((qty*price)[credit].abs().sum())
    return {"rows":len(df),"columns":len(df.columns),"start":str(date.min().date()),"end":str(date.max().date()),
            "gross":round(gross,2),"credits":round(credits,2),"net":round(gross-credits,2),
            "invoices":int(sales.InvoiceNo.nunique()),"customers":int(sales.CustomerID.nunique()),
            "repeatPct":round(100*float((orders>1).mean()),1),"countries":int(sales.Country.nunique()),
            "months":[{"label":str(k),"value":float(v)} for k,v in monthly.items()],
            "markets":[{"label":str(k),"value":float(v)} for k,v in countries.items()],
            "missingCustomer":int(df.CustomerID.isna().sum()),"missingDescription":int(df.Description.isna().sum()),
            "duplicateCandidates":int(df.duplicated().sum()),"nonpositivePrices":int(price.le(0).sum()),
            "creditRows":int(credit.sum()),"positiveRows":int(pos.sum()),
            "columnsInfo":[{"name":str(c),"missing":int(df[c].isna().sum()),"type":str(df[c].dtype)} for c in df.columns],
            "sample":[{str(k):None if pd.isna(v) else str(v) for k,v in row.items()} for row in df.head(12).to_dict("records")]}

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--input", required=True)
    p.add_argument("--output", default="src/default-data.js")
    a=p.parse_args()
    f=Path(a.input)
    df=pd.read_excel(f) if f.suffix.lower() in (".xlsx",".xls") else pd.read_csv(f)
    result=summarize(df)
    Path(a.output).write_text("const DEFAULT_DATA = "+json.dumps(result,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")
    print(json.dumps({k:v for k,v in result.items() if not isinstance(v,list)},indent=2))
