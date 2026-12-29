/**********************************************
> 名称：Keep 界面高度自定义精简
> 机制：完美适配 Egern compat_arguments / $argument 开关联动
**********************************************/

let body = $response.body;
const url = $request.url;

// 1. 解析 Egern 传入的 _compat.$argument 参数字符串 (例如: "tab_hide_mall=true&tab_hide_prime=false")
const args = {};
if (typeof $argument === "string" && $argument.length > 0) {
  $argument.split("&").forEach((pair) => {
    const [k, v] = pair.split("=");
    if (k) args[decodeURIComponent(k.trim())] = decodeURIComponent((v || "").trim());
  });
}

// 开关判断辅助函数（默认未传参时使用 defaultVal）
const isHide = (key, defaultVal = "true") => (args[key] ?? defaultVal) === "true";

try {
  let obj = JSON.parse(body);

  // 2. 【我的】页面精简 (people/my)
  if (url.includes("people/my") && obj.data) {
    if (isHide("mine_hide_floating", "true")) {
      obj.data.floatingInfo = {}; // 去除右下角悬浮活动球
    }
    if (isHide("mine_hide_member", "false")) {
      delete obj.data.memberInfo; // 去除【我的】页面会员卡片
    }
  }

  // 3. 启动页状态修复 (start)
  else if (url.includes("start") && obj.data) {
    obj.data.status = true;
  }

  // 4. 课程详情与预览解锁 (preview)
  else if (url.includes("preview") && obj.data) {
    if (isHide("course_hide_recommend", "true") && obj.data.detailSections) {
      obj.data.detailSections = Object.values(obj.data.detailSections).filter(
        (e) => e.sectionType !== "recommendation"
      );
    }
    if (isHide("course_unlock_preview", "true") && obj.data.extendInfo) {
      obj.data.extendInfo.startEnable = true;
      obj.data.extendInfo.hasPaid = true;
    }
  }

  // 5. 课程信息流精简 (twins/v4/feed/course)
  else if (url.includes("twins/v4/feed/course") && obj.data && obj.data.modules) {
    obj.data.modules = Object.values(obj.data.modules).filter((e) => {
      if (isHide("feed_hide_promo", "true") && e.code === "homepageCommonContainer") return false;
      if (isHide("feed_hide_live", "true") && e.code === "homepageLive") return false;
      return true;
    });
  }

  // 6. 底部导航栏与首页顶栏精细定制 (config/v3/basic)
  else if (url.includes("config/v3/basic") && obj.data) {
    if (obj.data.bottomBarControl && obj.data.bottomBarControl.tabs) {
      obj.data.bottomBarControl.defaultTab = "home";
      obj.data.bottomBarControl.tabs = Object.values(obj.data.bottomBarControl.tabs).filter((tab) => {
        const type = (tab.tabType || "").toLowerCase();
        const name = (tab.name || tab.title || "").toLowerCase();

        // 核心三项永久保留：首页(home)、运动(dynamic_sports)、我(personal)
        if (type === "home" || type === "dynamic_sports" || type === "personal") return true;

        // 其余底部菜单按开关独立控制
        if (type.includes("mall") || name.includes("商城") || name.includes("装备")) {
          return !isHide("tab_hide_mall", "true");
        }
        if (type.includes("prime") || type.includes("vip") || name.includes("会员")) {
          return !isHide("tab_hide_prime", "true");
        }
        if (type.includes("community") || type.includes("discover") || name.includes("社区") || name.includes("发现")) {
          return !isHide("tab_hide_community", "false");
        }
        if (type.includes("course") || name.includes("课程") || name.includes("练")) {
          return !isHide("tab_hide_course", "false");
        }

        // 其他新增推广 Tab
        return !isHide("tab_hide_other", "true");
      });
    }

    // 首页顶部标签简化开关
    if (isHide("home_minimal_tabs", "false")) {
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
