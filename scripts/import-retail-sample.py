"""Build an attributed, small UCI retail sample. Python standard library only.
Usage: python3 scripts/import-retail-sample.py /path/to/online+retail.zip
No dates, quantities, descriptions or invoice IDs are fabricated.
INR price adaptation and workflow/stock demo fields are documented in metadata.
"""
import sys, zipfile, io, json, hashlib, collections
from datetime import datetime, timedelta
from pathlib import Path
import xml.etree.ElementTree as ET

source = Path(sys.argv[1]).read_bytes()
archive = zipfile.ZipFile(io.BytesIO(source))
workbook = zipfile.ZipFile(io.BytesIO(archive.read('Online Retail.xlsx')))
ns = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
strings = []
for _, node in ET.iterparse(workbook.open('xl/sharedStrings.xml'), events=('end',)):
    if node.tag == ns+'si':
        strings.append(''.join(t.text or '' for t in node.iter(ns+'t')))
        node.clear()
invoices = collections.defaultdict(list)
invalid = set()
for _, row in ET.iterparse(workbook.open('xl/worksheets/sheet1.xml'), events=('end',)):
    if row.tag != ns+'row':
        continue
    fields = {}
    for cell in row.findall(ns+'c'):
        value = cell.find(ns+'v')
        if value is not None:
            fields[''.join(c for c in cell.attrib['r'] if c.isalpha())] = strings[int(value.text)] if cell.attrib.get('t') == 's' else value.text
    row.clear()
    try:
        invoice, sku, name = fields['A'], fields['B'], fields['C'].strip()
        date = datetime(1899,12,30) + timedelta(days=float(fields['E']))
        quantity, gbp = float(fields['D']), float(fields['F'])
        if not datetime(2011,6,13) <= date < datetime(2011,12,10):
            continue
        if invoice.startswith('C') or not fields.get('G') or not name or not sku[0].isdigit() or not quantity.is_integer() or not 1 <= quantity <= 3 or not .5 <= gbp <= 5:
            invalid.add(invoice)
            continue
        invoices[invoice].append({'sku':sku,'name':name.title(),'quantity':int(quantity),'gbp':gbp,'date':date.replace(microsecond=0).isoformat()+'.000Z'})
    except (KeyError, ValueError, IndexError):
        if fields.get('A'):
            invalid.add(fields['A'])
        continue
# One complete, modest invoice per available trading date; do not cherry-pick lines within invoices.
by_date = {}
for invoice, items in sorted(invoices.items()):
    if invoice in invalid or not 1 <= len(items) <= 5 or sum(i['quantity']*i['gbp']*100 for i in items) > 2500:
        continue
    date = items[0]['date'][:10]
    by_date.setdefault(date, (invoice, items))
selected = sorted(by_date.values(), key=lambda entry:entry[1][0]['date'])
products = {}
orders = []
for idx, (invoice, items) in enumerate(selected):
    order_items = []
    for item in items:
        sku = item['sku']
        category = 'Accessories' if any(word in item['name'].lower() for word in ['bag','purse','necklace','bracelet','key ring']) else 'Home and Kitchen'
        product_id = 'retail-'+sku
        price = round(item['gbp']*100, 2)  # Fixed demo adaptation: GBP 1 -> INR 100.
        products[product_id] = {
            'id':product_id,'name':item['name'],'sku':sku,'category':category,
            'price':price,'sourcePriceGBP':item['gbp'],
            'stock':0 if len(products)%13==0 else (5 if len(products)%7==0 else 10+len(products)%31),
            'status':'Active','imageUrl':'/placeholders/'+('accessories' if category=='Accessories' else 'home-and-kitchen')+'.svg',
            'createdAt':item['date'],'updatedAt':item['date']
        }
        order_items.append({'productId':product_id,'productName':item['name'],'category':category,'quantity':item['quantity'],'unitPrice':round(price*100),'sourcePriceGBP':item['gbp']})
    # Source does not contain fulfilment status: latest orders are explicitly demo workflow examples.
    age = (datetime(2011,12,9)-datetime.fromisoformat(items[0]['date'][:10])).days
    status = 'Pending' if age < 4 else 'Shipped' if age < 8 else 'Delivered'
    orders.append({'id':invoice,'buyer':'Buyer '+str(idx+1).zfill(3),'items':order_items,'status':status,'createdAt':items[0]['date'],'updatedAt':items[0]['date']})
out = Path('src/mocks/data')
out.mkdir(parents=True, exist_ok=True)
for filename, value in [('retail-products.json',list(products.values())),('retail-orders.json',orders)]:
    (out/filename).write_text(json.dumps(value, separators=(',',':'))+'\n')
metadata = {
    'title':'UCI Online Retail — small-invoice teaching sample',
    'creator':'Daqing Chen (2015)','doi':'10.24432/C5BW33',
    'source':'https://archive.ics.uci.edu/dataset/352/online+retail',
    'download':'https://archive.ics.uci.edu/static/public/352/online+retail.zip',
    'license':'CC BY 4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/',
    'archiveSha256':hashlib.sha256(source).hexdigest(),
    'referenceDate':max(o['createdAt'][:10] for o in orders),
    'firstDate':min(o['createdAt'][:10] for o in orders),
    'orders':len(orders),'products':len(products),
    'selection':'First eligible complete invoice per trading day from 2011-06-13 through 2011-12-09. Non-cancelled, 1–5 lines, quantities 1–3, GBP unit price 0.50–5.00, adapted invoice total at most INR 2500. Invalid invoices excluded in full.',
    'adaptations':'Prices use a fixed teaching scale of GBP 1 = INR 100, not a live or historical FX quote. Categories, stock, publication state, buyer aliases and fulfilment status are demo fields. Original invoice dates, IDs, descriptions and quantities retained. Customer IDs are not distributed.',
}
(out/'retail-source.json').write_text(json.dumps(metadata,indent=2)+'\n')
print(json.dumps(metadata,indent=2))
