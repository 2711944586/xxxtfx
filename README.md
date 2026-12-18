# LUMEN 光影租赁 · 信息系统分析与设计

本仓库包含 LUMEN 光影租赁的在线演示与课程论文。Windows 完整运行版、教室单文件版和演示手册位于课程工作区的 `系统/`。

## 在线演示

[打开 LUMEN 静态演示](https://2711944586.github.io/xxxtfx/) · [查看演示账号](https://2711944586.github.io/xxxtfx/demo/help.html)

用手机扫描课程工作区中的 `系统/LUMEN-在线演示二维码.png`，可直接打开 GitHub Pages 首页。页面左下角的光圈按钮可打开「静态演示」菜单，切换至顾客端、管理端和演示账号说明。手机扫码后可直接进入展厅或器材目录，也可点「播放开场短片」。

静态版提供开场短片、器材展厅、实拍图鉴、租赁估价和样例业务记录。预约提交、支付和后台数据修改由 Windows 完整运行版提供，可双击 `系统/LUMEN-本地运行/START.cmd` 启动。教室单文件版可双击 `系统/LUMEN-教室演示/LUMEN(1).exe` 启动。

手机端展厅支持左右滑动主图或点按下方缩略图切换型号。详情与实拍图鉴可在竖屏和横屏查看。管理端宽表格可左右滑动查看各列。

## 编译论文

论文成稿为 [摄影器材线上租赁信息系统.pdf](摄影器材线上租赁信息系统.pdf)。工程使用 XeLaTeX 和仓库自带字体。安装 TeX Live 或 MiKTeX 后，在仓库根目录运行以下命令。

```sh
xelatex -file-line-error -interaction=nonstopmode -halt-on-error main.tex
xelatex -file-line-error -interaction=nonstopmode -halt-on-error main.tex
xelatex -file-line-error -interaction=nonstopmode -halt-on-error main.tex
```

输出文件为 `main.pdf`。确认成稿版式后，将它复制为 `摄影器材线上租赁信息系统.pdf`。

## 项目结构

| 路径 | 内容 |
| --- | --- |
| `main.tex` | 论文正文、业务表格、插图编排和运行截图章节 |
| `摄影器材线上租赁信息系统.pdf` | 论文成稿 |
| `figures/cover/` | 论文封面使用的校标图 |
| `figures/source/` | 可编辑的 SVG 用例、交互、状态和四个功能域对象图、类图 |
| `figures/pdf/` | 与论文插图配套的 PDF 矢量文件 |
| `figures/screenshots/` | 本地运行演示系统的界面截图与 `index.json` 图页索引 |
| `fonts/` | 报告所用字体和 OFL 开源字体许可证 |
| `tools/generate_model_diagrams.py` | 生成四个功能域的对象图和类图 SVG 源图 |
| `site/frontend/showroom/` | 开场短片、器材展厅和共用展厅图片 |
| `site/frontend/customer/` | 顾客端预编译前端、器材图鉴与实拍图 |
| `site/frontend/admin/` | 员工后台预编译前端 |
| `site/demo/fixtures/` | 静态演示使用的脱敏样例数据 |
| `site/demo/api-adapter.js` | 将前端接口请求接入样例数据 |
| `site/demo/launcher.js`、`launcher.css`、`help.html` | 演示菜单和账号说明 |
| `tools/build_pages.py` | 生成可在项目子路径访问的静态页面 |
| `.github/workflows/pages.yml` | 构建并发布 GitHub Pages |

论文按四个功能域分别组织对象图、类图与核心状态图。推广与预约域跟踪预约档期占用，交付与在租管理域跟踪租赁订单，归还与租后服务域跟踪结算单，运营管理域跟踪单件器材。SVG 源图与同名 PDF 分别保存在相应目录中。后台菜单截图索引记录各张图片对应的页面名称与路由。

## 预览与发布

向 `main` 推送 `site/`、构建脚本或 Pages 工作流的修改后，GitHub Actions 会构建并发布静态页面。要按上线的 `/xxxtfx/` 子路径预览，从仓库根目录运行以下命令。每次构建请选择一个新的输出目录。

```sh
python tools/build_pages.py --base-path /xxxtfx --output .work/preview/xxxtfx
python -m http.server 8000 --directory .work/preview
```

预览地址为 `http://localhost:8000/xxxtfx/`。
