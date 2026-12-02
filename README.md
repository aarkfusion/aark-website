# AARK — aarkfusion.com

Handcrafted Kalamkari, Ikkat and handloom wear for women, men and kids.

- **Storefront:** static site (`index.html`, `checkout.html`, `admin.html` + `assets/`) on GitHub Pages
- **Backend:** Flask app in `backend/` on Render (orders, contact form, admin inventory)
- **Catalog:** generated from the business Google Sheets by `npm run sync`

```bash
npm install      # dependencies + pre-push hook
npm run serve    # preview at http://localhost:8080
npm test         # run the tests
```

Full developer guide: [CLAUDE.md](CLAUDE.md).
