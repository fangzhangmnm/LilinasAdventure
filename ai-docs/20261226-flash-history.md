# Flash 为什么没落，谁分走了它的市场？

> GPT-6（小版本、变体未知）· Codex · 2026-12-26 美东。莉莉娜讨论第 17 刀，依仓主本轮纠正，重查 Flash 的产业史。主要依据为当年公司年报、访谈、平台公告和实际采用者的迁移记录。因果排序是我的判断。

**Flash 最值钱的承诺，是让网站只做一份就能覆盖几乎所有访客。** PC 时代，给不同浏览器各做一遍太贵，网站愿意依赖 Flash。智能手机时代，想让 iPhone 用户也能用，就得另做一份。等这一份也能在电脑上跑，昂贵的重复劳动变成了维护 Flash 版。

这能解释一个表面上的矛盾。Flash 最像样的正面挑战者微软 Silverlight，曾拿下 Netflix 这样的大客户，最后却和它一起退场。真正分走市场的几方，甚至不必把 Flash 的本事全学一遍。

## 一、1996—2005 年，为什么大家肯为一家公司的格式做网站？

最早的 FutureSplash 让一小份文件在网页上画出流畅的矢量动画。1996 年微软把它用在 MSN，迪士尼跟进，Macromedia 当年买下它，推出 Flash 1.0。后来它陆续装进声音、交互脚本和视频。到 2002 年，Macromedia 已经公开主张，订房、购物、企业软件也可以在网页里做出桌面应用的手感。2005 年 Adobe 收购 Macromedia。见 [Adobe 提交给美国 FTC 的历史说明，第 3 页](https://www.ftc.gov/sites/default/files/documents/public_comments/privacy-roundtables-comment-project-no.p095416-544506-00085/544506-00085.pdf#page=3)和[当年的酒店订房案例](https://knowledge.wharton.upenn.edu/article/for-macromedia-the-future-belongs-to-non-pcs/)。

要明白 Flash 怎么赢，得看两次谈判。

第一次是 Macromedia 去找浏览器和电脑厂商。按 CEO Rob Burgess 在 [2004 年沃顿访谈](https://knowledge.wharton.upenn.edu/article/for-macromedia-the-future-belongs-to-non-pcs/)里的回忆，公司花了一两年，先谈网景，再谈微软随 IE 和 Windows 捆绑播放器，之后还有 Real 和苹果。PC 上免费铺播放器，向制作内容的一方卖工具和服务器软件。客户换浏览器，网站还可以用同一套画面、字体处理、动画和脚本。

第二次发生在每一家打算做网站的公司。CFO Betsey Nelson 回忆，覆盖三成人时，项目会上总有人质疑该不该用 Flash。过半以后，推广突然容易了。Burgess 又说，已经押注 Flash 的网站，换到播放器**新版本**时往往还会等覆盖九成。一个数字说平台被接受，另一个说网站敢放心交付，两者并不矛盾。

[Macromedia 2002 财年年报](https://www.sec.gov/Archives/edgar/data/913949/000101287002002697/d10k.htm)引用 NPD 调查，称 98% 的网络用户可以观看 Flash 内容。同一份年报的竞争章节已经指出两项威胁，**浏览器自己增加能力，操作系统厂商提供替代方案。** 当时的管理层看到了危险。到 2004 年，Nelson 仍预计手机上会重演 PC 的普及过程。当时日本 DoCoMo 和 KDDI 已经采用 Flash，这个预期有现实依据。

## 二、当年的竞争者是谁？

把两家公司的竞争清单按客户的采购问题重排。下面列的是各个时期有代表性的选择，不能当作同一年同一市场的份额排名。

| 客户要干什么 | 当时会比较谁 | 后来哪条路占了上风 |
| --- | --- | --- |
| 在网页里做动画、交互广告 | Flash 作者工具、Adobe LiveMotion、微软 Expression Blend。简单动图用 GIF，矢量图还可走 SVG | 网页接收 HTML、CSS、JavaScript、SVG、Canvas 等。作者仍可用原来的工具出片 |
| 给网页装一个能跑程序的环境 | 早期 Sun 的 Java Applet、同门 Director 配 Shockwave。后来微软 Silverlight 配 .NET，Sun 推 JavaFX | 浏览器逐步把图形、脚本、媒体能力做进来。额外装一套环境的吸引力下降 |
| 做地图、交易界面和富互联网应用 | Flash 配 Flex、微软 Silverlight、直接在网页里用 JavaScript 和 Ajax | 网页应用逐渐能原地更新、异步取数据，手机上还可单独做 App |
| 播视频、直播、订阅电影 | RealPlayer、Windows Media、QuickTime、Flash、Silverlight，背后还有服务器和内容保护方案之争 | 网站用浏览器视频接口，手机和电视也有专用 App。播放软件可以换，片库和会员还在 |
| 做游戏 | 网页里有 Shockwave、Flash、Unity Web Player。到了手机，原生开发、Unity、自研引擎和 Adobe AIR 都在争开发者 | 资金和玩家时间大量转向应用商店。留在网页的开发者可以用 Canvas、WebGL 等 |
| 发一部网络动画、养活作者 | Newgrounds 等门户和 YouTube 争观众、广告和作者 | 不需要交互的动画可以直接发成视频，观众用不着知道它由什么软件制作 |

有三个容易混淆的竞争关系。

- **Adobe 起初也是对手。** [2000 年 LiveMotion 发布现场](https://www.macworld.com/article/158330/seyboldlivemotion.html)，Adobe 一面支持 SVG，一面让自己的工具导出 Flash 文件。抢创作工具的收入，完全可以同时扩大 SWF 的读者群。
- **微软最接近正面复制整个生态。** [Adobe 2008 财年年报](https://www.sec.gov/Archives/edgar/data/796343/000079634309000007/form_10k.htm)把 Blend 列为 Flash Professional 的对手，把 Silverlight 列为 Flash 平台的对手，还在视频、企业应用两处再次点名微软。它也列了 JavaFX、Google Gears、Ajax、RealNetworks 等。早期团队对 Java Applet 的顾虑见[共同创办人 Jon Gay 访谈](https://www.red-gate.com/simple-talk/opinion/geek-of-the-week/jon-gay-geek-of-the-week/)。
- **到手机上连客户要买的东西都变了。** [Adobe 2012 财年年报，第 29 页](https://www.adobe.com/content/dam/cc/en/investor-relations/pdfs/ADBE-10K-FY12-FINAL.pdf#page=29)把平台自带开发环境、Unity、Appcelerator 等列为移动开发对手。跨平台仍然值钱。开发者可以共享代码，分别打包成几种 App，无须要求手机浏览器都装同一个插件。

## 三、2007—2012 年，苹果怎样绕过 Flash 的装机优势？

最能说明问题的是一笔发生在乔布斯公开信之前三年的合作。

**2007 年，初代 iPhone 没有 Flash，却有 YouTube。** 苹果的[上市前公告](https://www.apple.com/newsroom/2007/06/20YouTube-Live-on-Apple-TV-Today-Coming-to-iPhone-on-June-29/)说，YouTube 正把视频转成 H.264，首日会有一万多条可看，苹果做了专用应用。Adobe 在 2010 年初仍自报全球超过四分之三的网络视频播放经由 Flash。可见，哪怕播放量巨大，掌握片库、用户和分发入口的仍然可以是别人。

这解释了苹果为什么付得起拒绝 Flash 的代价。优先让热门内容换一条路进来，就能消除一部分消费者购买新手机的顾虑。其余网站反过来要考虑错过这些消费者的代价。

乔布斯在 [2010 年公开信](https://osxdaily.com/2010/04/29/steve-jobs-posts-his-thoughts-on-flash/)里讲了耗电、触控、稳定性和开放标准。他也明说，苹果不愿让开发者等一家跨平台工具公司决定何时支持系统新功能。这是苹果对自身利益的陈述。单凭这封信，推不出苹果唯一的动机是抽成，也推不出 Flash 在手机上技术上跑不了。

Android 提供了另一个观察点。部分 Android 设备的系统浏览器支持过 Flash。[2012 年推出的 Android 版 Chrome 没有带上它](https://arstechnica.com/gadgets/2012/02/adobe-confirms-no-flash-for-chrome-on-android/)。[Adobe 自己的年报](https://www.adobe.com/content/dam/cc/en/investor-relations/pdfs/ADBE-10K-FY12-FINAL.pdf#page=29)把苹果的市场份额和拒绝支持列为原因之一，解释了公司为何在 **2011 年**决定停止移动浏览器版的新开发，转向 AIR 打包独立应用。至此，靠浏览器覆盖新一代个人设备的计划已经落空。

## 四、各行各业为什么在不同年份离开？

**网页应用，先丢了新增项目。** 早在 2000 年，Jakob Nielsen 就在[猛烈批评整站 Flash](https://www.nngroup.com/articles/flash-99-percent-bad/)，抱怨片头挡路、滚动条各做各的。这只能说明当时的痛点。更有说服力的是后来真正做过两套实现的人。[Google 地图团队在 2011 年](https://mapsplatform.googleblog.com/2011/09/maps-api-for-flash-deprecation.html)解释，2008 年为性能和跨平台一致性推出 Flash API，三年后其流量占比仍小，用到独有功能的应用很少。浏览器的 JavaScript 又快又一致了。他们决定把新功能集中到同时支持手机的 JavaScript 版。

**游戏，钱会先于旧作品搬走。** 门户时代，作者把赞助商的商标和链接放进游戏，SWF 传到越多小站，赞助商得到的流量越多。[开发者回忆与 Kongregate 前 CEO 的补充](https://www.fortressofdoors.com/the-future-of-games-is-an-instant-flash-to-the-past/)还记下门户竞拍抬高价格、赞助回报变薄的过程。后来，抢玩家的地方变成了手机桌面和应用商店。以《糖果传奇》开发商 [King 的上市文件](https://www.sec.gov/Archives/edgar/data/1580732/000119312514094529/d564433df1a.htm)为例，网页游戏用 Flash，移动引擎让一套代码覆盖 iOS 和 Android。2012 年移动玩家贡献公司全年交易总额的 **10%**，2013 年就到 **70%**。这是该公司 gross bookings 的构成，不能外推成全行业收入份额。它说明公司完全可以在网页仍用 Flash 时就把重心转走。

**动画，观众和广告可以跟着视频走。** [Newgrounds 的 2012 年站史](https://www.newgrounds.com/wiki/about-newgrounds/history/flash-portal-history/flash-portal-history-2012)记下他们改版时拿掉了 Flash 字样，准备同时接视频、HTML5 和 Unity。[创办人 Tom Fulp 在 2014 年回忆](https://www.newgrounds.com/bbs/topic/1372021)，有些动画师最初去 YouTube 开账号是为了对付搬运，后来频道网络带着广告保价和签约资金来抢人。这是一方当事人的观察。动画师继续用 Flash 画画，发出去的是视频，创作工具、发布格式、社区三者就此分开。

**视频，需要等浏览器补上真正赚钱的功能。** [2010 年 YouTube 的 HTML5 试验](https://blog.youtube/news-and-events/introducing-youtube-html5-supported/)还不支持带广告、字幕或注解的视频。到 [2015 年 1 月改以 HTML5 为主](https://developers.google.com/media/pdf/Youtube-HTML5-VP9-Case-Study.pdf)，网站已能借浏览器的 Media Source Extensions 按带宽切换清晰度。付费片库还要解决内容授权播放等问题。[Netflix 在 2013 年列出迁移条件](https://netflixtechblog.com/html5-video-at-netflix-721d1f143979)，[2017 年回顾进展](https://netflixtechblog.com/update-on-html5-video-for-netflix-fbb57e7d7ca0)。它换掉的是微软 Silverlight。两家视频巨头从不同插件出发，最后选择了相似的浏览器能力。

一个很好的对照来自 [Facebook 工程团队 2015 年 12 月的公告](https://engineering.fb.com/2015/12/18/web/why-we-chose-to-move-to-html5-video/)。同一家公司在同一页宣布，所有网页视频默认切去 HTML5，游戏还在跟 Adobe 合作维护。视频服务换一套播放器，可以带走整座片库。一万款游戏各自带着自己的逻辑和素材，换播放器得考虑一万份程序的行为。后一句是我对迁移成本的解释。

**广告，采购方直接改变了交付条件。** Google 宣布旗下指定渠道从 [2016 年 6 月底不再接收新 Flash 展示广告，2017 年 1 月 2 日停止投放](https://blog.google/products/marketingplatform/360/google-display-ads-go-100-html5/)。[视频广告在 2017 年 4 月、7 月分两步退出](https://blog.google/products/admanager/google-video-ads-shift-html5-mid-2017/)。对广告公司而言，哪怕办公室每台电脑都还能播 Flash，只要主要投放渠道不收，下一张订单就得换格式。

## 五、浏览器厂商又帮了它几年，随后加速了退场

[桌面 Chrome 在 2010 年把 Flash 默认集成进稳定版](https://blog.chromium.org/2010/06/enabling-adobe-flash-player-support-in.html?hl=en)。[Firefox 在 2013 年](https://blog.mozilla.org/futurereleases/2013/09/24/plugin-activation-in-firefox/)列出插件带来的卡死、崩溃和安全事故，决定收紧权限，却特地为新版 Flash 破例。网站依赖太广，有些用途甚至没有可供用户点击的画面。彼时，拿掉它会让浏览器自己吃亏。

到了 2016 年，Google 说[当时九成以上的 Flash 加载发生在后台](https://blog.google/products-and-platforms/products/chrome/flash-and-chrome/)，包括页面分析等。Safari 开始[默认向网站隐藏插件，让双版本网站优先送 HTML5](https://webkit.org/blog/6589/next-steps-for-legacy-plug-ins/)，Chrome 也[逐步改变默认设置](https://blog.chromium.org/2016/12/roll-out-plan-for-html5-by-default.html?hl=en)。这会反过来改变网站的账。每多一次授权提示，就多一次访客放弃的机会，继续维护插件版的回报进一步降低。

| 观察谁 | 当时的记录 | 可以回答什么 |
| --- | --- | --- |
| [Macromedia 引用的 NPD 调查](https://www.sec.gov/Archives/edgar/data/913949/000101287002002697/d10k.htm) | 2002 财年报称 98% 的网络用户能看 Flash | 能不能播放 |
| [Google 的桌面 Chrome 数据](https://blog.google/products-and-platforms/products/chrome/saying-goodbye-flash-chrome/) | 2014 至 2017 年，每天到过含 Flash 站点的用户从 80% 降到 17% | 当天有没有遇到，包含后台使用 |
| [W3Techs 的网站抽样](https://w3techs.com/technologies/history_overview/client_side_language/all/y) | 2015、2017、2020 年初，能检测到 Flash 的站点分别占 12.1%、7.3%、2.8% | 网站还留没留，无法证明访客真的运行过 |

三行不能拼成一条市场份额曲线。后两行共同说明，[Adobe 在 2017 年 7 月宣布退出、2020 年底结束支持、2021 年 1 月 12 日开始阻止播放](https://www.adobe.com/products/flashplayer/end-of-life.html)之前，使用量就已经显著下滑。浏览器限制既推动迁移，也影响了测量结果。

## 六、给几个流行的死因排个顺序

**最根本的是分发优势反转。** 只要 PC 上的兼容性能替网站省下足够多的钱，人们愿意忍受插件的毛病。手机让网站必须另找出路，浏览器又让那条出路可以覆盖 PC。这两个变化合在一起，才解释得了为什么连桌面版也失去价值。

**接下来是投资转向。** 游戏公司的付费玩家、动画师的观众、广告公司的订单分别向别处集中。网站和开发者逐渐没有理由再为下一版 Flash 投入。Adobe 也有另一条能挣钱的路。[它在 2015 年宣布 Flash Professional 改名 Animate](https://blog.adobe.com/en/publish/2015/11/30/welcome-adobe-animate-cc-a-new-era-for-flash-professional)，当时自报用该工具创作的内容已有三分之一以上使用 HTML5。Unity 也[从 5.4 移除了自家 Web Player](https://docs.unity3d.com/cn/2018.3/Manual/Web.html)，仍可以继续卖引擎。

**安全、耗电、稳定性影响了淘汰的速度和方式。** 如果这些单独就足以解释结局，早年的浏览器厂商很难解释为何还要争相集成它、给它豁免。反过来，假如下载更快、漏洞更少，也解决不了主要投放渠道不收和大量新设备没有这个运行环境的问题。

回头看 2004 年的预测，真正变了的是谁需要说服谁。PC 时代，Macromedia 去说服浏览器替它装播放器。初代 iPhone 上市时，苹果能直接说服 YouTube 为它换一种交付方式。两次谈判的差别，解释了为什么同样的普及策略只成功了一次。
