/**********************************************
> 名称：Keep 界面高度自定义精简脚本 (Egern 定制版)
> 说明：配合 YAML 模块的 env 开关实现可视化按需精简
**********************************************/

let body = $response.body;
const url = $request.url;

// 读取 Egern 模块环境变量，未配置时默认开启去广告，保留常用 Tab
const env = (typeof $environment !== "undefined" && $environment.variables) ? $environment.variables : {};
const isEnabled = (key, defaultVal = "true") => (env[key] ?? defaultVal) === "true";

try {
  let obj = JSON.parse(body);

  // 1. 【我的】页面精简 (people/my)
  if (url.includes("people/my") && obj.data) {
    if (isEnabled("MY_REMOVE_FLOATING", "true")) {
      obj.data.floatingInfo = {}; // 去除右下角悬浮活动广告
    }
    if (isEnabled("MY_REMOVE_MEMBER", "false")) {
      delete obj.data.memberInfo; // 去除“我的”页面会员横幅卡片（默认保留，防止误伤）
    }
  }

  // 2. 启动页状态修复 (start)
  else if (url.includes("start") && obj.data) {
    obj.data.status = true;
  }

  // 3. 课程预览与解锁状态 (preview)
  else if (url.includes("preview") && obj.data) {
    if (isEnabled("COURSE_REMOVE_RECOMMEND", "true") && obj.data.detailSections) {
      obj.data.detailSections = Object.values(obj.data.detailSections).filter(
        (e) => e.sectionType !== "recommendation"
      );
    }
    if (isEnabled("COURSE_UNLOCK_PREVIEW", "true") && obj.data.extendInfo) {
      obj.data.extendInfo.startEnable = true;
      obj.data.extendInfo.hasPaid = true;
    }
  }

  // 4. 课程信息流精简 (twins/v4/feed/course)
  else if (url.includes("twins/v4/feed/course") && obj.data && obj.data.modules) {
    obj.data.modules = Object.values(obj.data.modules).filter((e) => {
      if (isEnabled("FEED_REMOVE_COMMON_CONTAINER", "true") && e.code === "homepageCommonContainer") return false;
      if (isEnabled("FEED_REMOVE_LIVE", "true") && e.code === "homepageLive") return false;
      return true;
    });
  }

  // 5. 底部导航栏与顶部 Tab 定制 (config/v3/basic)
  else if (url.includes("config/v3/basic") && obj.data) {
    // 5.1 底部导航栏精细化开关（你想保留哪个就把对应的 env 改为 false）
    if (obj.data.bottomBarControl && obj.data.bottomBarControl.tabs) {
      obj.data.bottomBarControl.defaultTab = "home";
      obj.data.bottomBarControl.tabs = Object.values(obj.data.bottomBarControl.tabs).filter((tab) => {
        const type = (tab.tabType || "").toLowerCase();
        const name = (tab.name || tab.title || "").toLowerCase();

        // 严格保留核心三项：首页(home)、运动(dynamic_sports)、我(personal)
        if (type === "home" || type === "dynamic_sports" || type === "personal") return true;

        // 其余按钮根据环境变量开关按需放行或隐藏
        if (type.includes("mall") || name.includes("商城") || name.includes("装备")) {
          return !isEnabled("HIDE_TAB_MALL", "true");
        }
        if (type.includes("prime") || type.includes("vip") || name.includes("会员")) {
          return !isEnabled("HIDE_TAB_PRIME", "true");
        }
        if (type.includes("community") || type.includes("discover") || name.includes("社区") || name.includes("发现")) {
          return !isEnabled("HIDE_TAB_COMMUNITY", "false"); // 默认放行社区/发现，避免精简过度
        }
        if (type.includes("course") || name.includes("课程") || name.includes("练")) {
          return !isEnabled("HIDE_TAB_COURSE", "false"); // 默认放行课程入口
        }

        // 未知新增推广 Tab 根据总开关决定
        return !isEnabled("HIDE_TAB_OTHER", "true");
      });
    }

    // 5.2 首页顶部 Tab 控制（默认不强行覆盖原版顶部标签，设为 true 才启用墨鱼极简双标签）
    if (isEnabled("FORCE_MINIMAL_HOME_TABS", "false")) {
      obj.data.homeTabs = [
        { type: "homeRecommend", order: 1, name: "推荐", schema: "keep://homepage/homeRecommend", showInFewDays: 7, reverseSwitch: false, default: true },
        { type: "homePrime", order: 2, name: "会员", schema: "keep://coursepage/homePrime", showInFewDays: 7, reverseSwitch: false, default: false }
      ];
    }
  }

  body = JSON.stringify(obj);
} catch (err) {
  console.log("Keep自定义脚本执行异常: " + err);
}

$done({ body });
