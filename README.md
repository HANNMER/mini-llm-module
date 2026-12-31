# HANNMER · Voyager

在仓库目录运行 `python3 -m http.server 3000`，用浏览器访问 `http://localhost:3000/`。WebGL 可用时，首页会加载 3D 模型，加载失败时会显示探测器图片。右下角可暂停动画。正文中的论文链接、外部插图和 GitHub 代码链接需要网络。

首页和个人经历在 index.html。学习航线的章节顺序和名称集中在 track.js，阅读页正文在 notes/，共用 notes/reader.css。

笔记以 [原学习报告](https://github.com/HANNMER/mini-llm-module/tree/ec73d1c/reports) 为基础，按模型架构、训练、推理与部署组织。分布式训练篇把重复的优化器推导收入折叠附录。缺失或外部插图用结构说明及链接补充。

首页使用 [NASA Voyager 3D 模型](https://science.nasa.gov/resource/voyager-3d-model/)。渲染器源码在 `src/voyager-renderer.js`，发布文件在 `assets/voyager-renderer.js`。Three.js 许可见 `assets/Three-LICENSE`。

修改渲染器后，可在临时目录中安装 `three@0.171.0` 和 `esbuild@0.25.12`。回到仓库目录，将 `NODE_PATH` 设为该临时目录下的 `node_modules`，用其中的 esbuild 执行 `src/voyager-renderer.js --bundle --minify --supported:template-literal=false --outfile=assets/voyager-renderer.js`。
星空为程序生成的示意背景。数学公式使用 MathJax 3.2.2，许可见 notes/MathJax-LICENSE。
