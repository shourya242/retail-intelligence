# Retail Intelligence

A browser-based data exploration workspace, with a real historical retail analytics case study and a reusable import workflow. Built as a portfolio project by Shourya Grover, B.Tech CSE (Data Science), Bennett University (2024–2028).

## Open and use

Open `index.html` in a current desktop browser (Safari, Chrome, Firefox or Edge). No install, API key, account, or server is required. For GitHub Pages, publish the repository root containing `index.html`.

### Explore the built-in case study

The initial dashboard uses **actual** computed aggregates from UCI's Online Retail dataset (541,909 transaction line records from a UK-based online retailer, 2010–2011). Review monthly gross line value, country rankings, sales invoices, known customers, data quality, and a 12-record source preview. The bundled dashboard contains summaries and those source rows, not the entire workbook.

### Import your own dataset

1. Click **Upload dataset** and choose a CSV, TSV, or JSON file (a flat array of objects).
2. Choose a grouping column, numeric measure, and aggregation (count, sum, average, or sum of two columns' products).
3. For ISO-formatted date columns, choose Month grouping.
4. Review column completeness and type inference in Data quality.
5. In Data preview, search values and browse rows. Export the grouped result as CSV.

For Excel sheets, save the worksheet as CSV first. Files are processed client-side and not transmitted by this application. Refreshing the page clears your imported dataset. The app supports files up to 50 MiB, one million rows and 250 fields, but performance depends on browser memory and file shape. Nested JSON, multi-sheet workbook parsing, arbitrary date formats, currency symbols and locale-specific decimal commas are not supported. Blank cells and invalid numeric values are handled explicitly. Row groups are capped in charts for readability; CSV includes complete grouped results. For the built-in case study, Export analysis downloads monthly totals, column quality or the source sample according to the active tab.

## Dataset provenance

- Chen, D. (2015). *Online Retail*. UCI Machine Learning Repository. DOI: [10.24432/C5BW33](https://doi.org/10.24432/C5BW33).
- [Official dataset documentation](https://archive.ics.uci.edu/dataset/352/online%2Bretail) and [original workbook ZIP](https://archive.ics.uci.edu/static/public/352/online+retail.zip).
- Dataset: [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The case study transforms the source data into aggregate measures and a short original-record sample. All values use GBP. December 2011 is a partial month.
- Gross = positive quantity × positive unit price, excluding invoice numbers beginning with C. Credits = absolute line value of positive-price rows with negative quantity or C-prefix invoices. Net = gross minus credits (not profit; the source lacks costs).
- Exact duplicate candidates are counted but kept because the dataset does not establish whether they are accidental. Missing customer IDs are excluded only from customer-level metrics. Repeat purchasers are identified customers with at least two distinct positive-sales invoices.

## Rebuild actual data

Download and unzip the workbook from the official link, then run:

```sh
python3 -m pip install -r requirements.txt
python3 analysis.py --input "path/to/Online Retail.xlsx"
python3 build.py
node tests/core.test.js
```

`analysis.py` loads the real workbook, computes historical metrics and writes `src/default-data.js`. `build.py` combines the HTML, styling, JavaScript, and historical summary into a self-contained `index.html`.

## Project structure

- `index.html` — standalone deployable application.
- `src/core.js` — CSV/TSV/JSON parsing, profiling, group aggregation, safe CSV export.
- `src/app.js` — dashboard interaction and rendering.
- `src/style.css` — responsive interface.
- `src/default-data.js` — reproducible case study results.
- `analysis.py` — historical dataset processing in Python/pandas.
- `tests/core.test.js` — parser, missing values, date grouping, aggregation and export tests.

## Limitations and scope

This is an exploratory analytics prototype, not an enterprise reporting or forecasting system. It does not persist individual uploads, connect to databases, calculate profit, or support authentication. Historical results are descriptive rather than predictions. It does not claim commercial deployment, clients or production business impact.

Source dataset licensing is separate from the application source. Review the source before publishing and verify attribution remains intact.
