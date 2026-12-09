# Where the G1's named suppliers are (read 2026-12-09)

For the supply chain map. An org gets a `place` only where a page says where the company is
(docs/graph.md); a city in a company's name isn't one.

The filings first: the supplier tables in the first inquiry reply (pp. 8-1-1-138, 157 to 160,
163, 8-1-1-133) give a founding date, main business and why Unitree works with each supplier,
and no address. The second reply and the prospectus (top-supplier table) give names
and amounts only. So every place below is from the company's own site.

Placed:
- inspire (Inspire Robotics): https://inspire-robots.com/about%20us/contactus/ , the site
  Unitree's own Inspire hand page links. "北京因时科技股份有限公司创立于2016年，公司总部位于北京石景山".
  The site prints 北京因时科技股份有限公司, not 北京因时机器人科技有限公司 (node `yinshi`), so the
  place stays on `inspire` and isn't carried to `yinshi`.
- weijian: https://www.weikeng.com.cn/danye_31_92.html (service locations) prints
  "威健国际贸易(上海)有限公司" then "上海市长宁区天山西路 1068号A栋8楼".
- qiangnao: https://www.brainco-hz.com/#/company/contact (the site Unitree's BrainCo hand page
  links; script-built, read in a browser) prints "浙江强脑科技有限公司 地址：" then
  "杭州市余杭区人工智能小镇1号楼 201". Placed at Hangzhou (Yuhang is one of its districts). A plain
  fetch of that URL returns only the script shell.
- tiandiao: https://www.tdjmzz.com/ "地址：浙江省湖州市德清县新安镇中南高科运河智谷36-2栋". Placed at
  Deqing (GeoNames 1812981, the county seat); Xin'an town is in Deqing county.

Not placed:
- yaoli: no site found under the exact name; search returns only similar names.
- yichuang: no site found.
- kaidafeng: kdfjmwj.com (listed by search) returns an empty body to a plain fetch and to a browser.
- ruifeng: hzrfdzkj.com (listed by a third-party page) now serves unrelated, obfuscated content.
- yinshi: no site of its own under that exact name (see inspire above).
- brainco: the same brainco-hz.com contact page lists three companies under BrainCo: 浙江强脑科技有限公司
  (Hangzhou), 深圳心流科技有限公司 (Shenzhen) and BrainCo Inc. (Somerville, MA). The node is
  "BrainCo" as Unitree prints it, and nothing says which of the three that is. brainco.tech says
  only "BrainCo thrives in the Greater Boston area".

Registry aggregators (qcc, tianyancha and the like) give registered addresses for most of these;
they aren't the company's own statement and weren't used.
