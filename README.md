# 摄影器材租赁信息系统设计论文

本仓库包含课程论文、可编辑的 UML 矢量图、配套排版字体，以及从本地演示系统采集的运行截图。论文成稿位于根目录的 [摄影器材线上租赁信息系统.pdf](摄影器材线上租赁信息系统.pdf)，正文和截图章节由 `main.tex` 编译生成。

## 编译论文

工程使用 XeLaTeX 和仓库自带字体，避免依赖系统字库。安装 TeX Live 或 MiKTeX 后，在仓库根目录运行：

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
| `.github/workflows/pages.yml` | 静态网站文件迁入后可启用的 GitHub Pages 工作流 |

论文按四个功能域分别组织对象图、类图与核心状态图。推广与预约域跟踪预约档期占用，交付与在租管理域跟踪租赁订单，归还与租后服务域跟踪结算单，运营管理域跟踪单件器材。SVG 源图与同名 PDF 分别保存在相应目录中。后台菜单截图索引记录各张图片对应的页面名称与路由。

## GitHub Pages 静态部署

当前仓库保存的是论文和系统运行截图，尚未包含非 exe 网站源码，因此 Pages 工作流在根目录出现 `site/index.html` 后才部署静态文件。迁入源码并生成静态页面时，将部署输出放在 `site/`，确认其中含有入口 `index.html`，随后在 GitHub 仓库设置中将 Pages 发布来源设为 GitHub Actions。后续对 `site/` 的提交会触发工作流上传和发布该目录。

当前没有把本地 exe 演示程序或其运行数据加入仓库。静态站点迁入后可继续在 `site/` 部署，也可调整工作流路径以匹配实际构建目录。
