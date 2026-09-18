# Chulbuli — website

A static catalogue site. No database, no server, no build step, no monthly cost.
Orders are routed to WhatsApp.

---

## What's in here

```
index.html          Home
collection.html     Full catalogue with working filters
product.html        Product page (reads ?id= from the address)
about.html          Our story
contact.html        WhatsApp / Instagram
assets/js/products.js   ← THE ONLY FILE YOU EDIT REGULARLY
assets/js/app.js        Behaviour. Don't edit unless you want to change how it works.
assets/css/style.css    Design system and all animation.
assets/img/             Product photos, already converted to WebP.
```

---

## Running it on your laptop

Open a terminal in this folder and run:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

Do not open `index.html` by double-clicking it — the filters and product pages
need a server to work.

---

## Adding a product

1. Put the photos in `assets/img/` as `.webp`. Use the script in
   "Preparing photos" below to convert them.
2. Open `assets/js/products.js`.
3. Copy one product block, paste it, change the values.
4. Save. Refresh the browser. Done.

Every field is explained in a comment at the top of that file.

To mark something sold out, change `soldOut: false` to `soldOut: true`.
It stays visible on the site with an "Ask availability" tag, so people still
message you about it.

---

## Preparing photos

Product images should be **4:5 portrait**. The site needs two sizes of each:
a large one and a small one ending in `-sm`.

Save this as `convert.py` next to a folder called `new-photos`, then run
`pip install pillow` once, and `python3 convert.py` each time:

```python
from PIL import Image
import os

os.makedirs("assets/img", exist_ok=True)
for f in os.listdir("new-photos"):
    if not f.lower().endswith((".jpg", ".jpeg", ".png")):
        continue
    im = Image.open("new-photos/" + f).convert("RGB")
    w, h = im.size
    if h / w > 1.25:                       # too tall, crop from the top third
        nh = int(w * 1.25)
        im = im.crop((0, int((h - nh) * 0.15), w, int((h - nh) * 0.15) + nh))
    else:                                  # too wide, crop the centre
        nw = int(h / 1.25)
        im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    name = os.path.splitext(f)[0]
    for suffix, width in (("", 1200), ("-sm", 560)):
        c = im.copy()
        c.thumbnail((width, width * 3))
        c.save(f"assets/img/{name}{suffix}.webp", "WEBP", quality=80)
    print("done", name)
```

Then in `products.js` refer to them by name without the extension:
`images: ["gulaabi-1", "gulaabi-2"]`.

---

## Putting it online

### 1. Push to GitHub

- Create a free GitHub account.
- Make a new repository called `chulbuli`, set it to **Private**.
- Upload every file and folder from here. GitHub's web uploader handles
  drag-and-drop of the whole folder.

### 2. Connect Vercel

- Sign up at vercel.com with your GitHub account. Free tier is enough.
- Click **Add New → Project**, pick the `chulbuli` repository.
- Framework preset: **Other**. Leave build command and output directory empty.
- Click **Deploy**.

You'll get a temporary address like `chulbuli.vercel.app`. Check it works.

### 3. Point chulbuli.in at it

In Vercel: **Project → Settings → Domains → Add**, type `chulbuli.in`.
Vercel will show you two records to create.

In GoDaddy: **My Products → Domains → chulbuli.in → DNS → Manage Zones**.

- Find the existing `A` record for `@` and edit it. Set the value to the IP
  address Vercel gave you (usually `76.76.21.21`).
- Find or add a `CNAME` record for `www`. Set the value to the address Vercel
  gave you (usually `cname.vercel-dns.com`).
- Delete any GoDaddy parking or forwarding records for `@` and `www`.

DNS takes anywhere from ten minutes to a few hours. Vercel's Domains page
shows a green tick when it's live, and issues the HTTPS certificate itself.

### 4. From then on

Edit `products.js` on GitHub directly in the browser, click **Commit**, and
Vercel republishes the site in about thirty seconds. That's the whole workflow.

---

## Things to change before launch

- `WHATSAPP` and `INSTAGRAM` at the bottom of `products.js`.
- The real prices in `products.js` — the current ones are placeholders.
- `SIZE_CHART` — waist and length are estimates. Measure a real garment.
- Replace the placeholder product photos with the new shoot.
