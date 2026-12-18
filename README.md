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
| `site/frontend/` | 从 LUMEN Windows 运行包提取的预编译前端、字体、图片和视频 |
| `site/demo/` | 脱敏的内置样例数据、演示接口和登录说明 |
| `tools/build_pages.py` | 生成可在项目子路径访问的静态页面 |
| `.github/workflows/pages.yml` | 构建并发布 GitHub Pages |

论文按四个功能域分别组织对象图、类图与核心状态图。推广与预约域跟踪预约档期占用，交付与在租管理域跟踪租赁订单，归还与租后服务域跟踪结算单，运营管理域跟踪单件器材。SVG 源图与同名 PDF 分别保存在相应目录中。后台菜单截图索引记录各张图片对应的页面名称与路由。

## GitHub Pages 静态部署

[打开 LUMEN 静态演示](https://2711944586.github.io/xxxtfx/) · [查看演示账号](https://2711944586.github.io/xxxtfx/demo/help.html)

静态版沿用本地系统的开场短片、展厅、顾客端和员工后台。使用内置样例浏览器材及档期、估算租赁方案，并查看样例订单和运营记录。预约提交、支付和数据修改在 Windows 本地系统内操作。随交付解压的 `系统/LUMEN-Local/START.cmd` 会启动原有 Spring Boot、MySQL 和 Nginx 服务。

向 `main` 提交网站或构建脚本的修改会触发部署。工作流从 Pages 读取发布路径，并且只上传生成的静态文件。在本机预览时，从仓库根目录选择一个新输出目录并运行：

```sh
python tools/build_pages.py --output .work/preview
python -m http.server 8000 --directory .work/preview
```

然后打开 `http://localhost:8000/`。
