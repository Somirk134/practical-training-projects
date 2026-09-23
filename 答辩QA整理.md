# 答辩 Q&A 整理（管理后台 + 微信小程序）

> 每个问题提供 **简单回答**（30 秒口述版）和 **详细回答**（老师追问版）。

---

## 一、管理后台（RuoYi）

---

### 1. 首页图表文字截取

**Q：首页图表文字截取用的什么？**

#### 简单回答

首页「热门建筑排行」图表用了自定义方法 `truncateLabel`，超过 6 个字就截断并加 `...`，通过 ECharts 的 `axisLabel.formatter` 实现。

#### 详细回答

- **组件位置**：`shixun-server/ruoyi-ui/src/views/dashboard/RankVerticalChart.vue`
- **截取方法**：`truncateLabel(value, maxLength = 6)`
  ```js
  return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value
  ```
- **调用方式**：在 ECharts 配置里，`xAxis.axisLabel.formatter` 调用 `truncateLabel`
- **补充说明**：
  - 完整文字仍可在 tooltip 中查看
  - 另外两个排行图（建筑识别排行、VR 查看排行）使用 `RankHorizontalChart.vue`，没有做文字截取
  - 首页图表数据目前在 `index.vue` 中是模拟数据

---

### 2. 建筑管理 — 照片上传

**Q：建筑管理里照片上传功能是如何实现的？**

#### 简单回答

照片先通过 `el-upload` 上传到 OSS 接口 `/travel/oss/upload`，拿到图片链接后，再和建筑表单一起提交保存。

#### 详细回答

**前端流程：**

1. 使用 Element UI 的 `el-upload` 组件
2. 上传地址：`VUE_APP_BASE_API + '/travel/oss/upload'`
3. 请求头携带 `Authorization: Bearer <token>`
4. 上传字段包括：景点封面（`pictureUrl`）、景点背景（`backgroundCover`）、音频、富文本图片等
5. 上传成功后，将返回的 URL 填入表单，最后调用新增/修改接口一并提交

**后端流程：**

1. `OssController.upload()` 接收 `MultipartFile`
2. 通过 `OSSFactory.build()` 获取云存储服务
3. 调用 `AliyunCloudStorageService.uploadSuffix()` 上传到阿里云 OSS
4. 返回图片访问 URL

**关键文件：**

- 前端页面：`ruoyi-ui/src/views/scenic/index.vue`
- 上传接口常量：`ruoyi-ui/src/api/travel/scenicSpot.js`
- 后端控制器：`travel/.../controller/OssController.java`

---

### 3. 宣传视频 — 排序功能

**Q：宣传视频的排序功能是什么？**

#### 简单回答

排序字段是 `inx`，表示显示顺序，后台设置后，小程序端拉取视频列表时按这个顺序展示。

#### 详细回答

- **后台页面**：`ruoyi-ui/src/views/doorway/video.vue`
- **排序字段**：`inx`（整数），表格展示，弹窗中用 `el-input-number` 编辑
- **后端实体**：`TravelVideo.inx`
- **接口**：`GET/POST /travelVideo/list|add|update`
- **小程序端**：`rBuild.js` 调用 `GET /travelVideo/list`，首页只取前 5 条（`.slice(0, 5)`）
- **作用**：统一控制后台列表和小程序「热剧游山农大」模块的展示顺序

---

### 4. Banner 图管理 — 地址

**Q：Banner 图管理里的「地址」是什么？**

#### 简单回答

Banner 地址是点击后的跳转路径，主要是小程序页面路径，不是物理地址。

#### 详细回答

- **后台页面**：`ruoyi-ui/src/views/activity/index.vue`
- **字段说明**：
  - `url`：跳转链接（表单标签为「Banner地址」）
  - `type`：链接类型
    - `1` = 内部链接（小程序页面路径）
    - `2` = 外部链接
- **小程序跳转**：`rBuild.js` 中 `goactivity()` 执行
  ```js
  wx.navigateTo({ url: "/pages" + item.url })
  ```
- **数据来源**：`GET /activ/list`，只展示 `status == 1`（已发布）的 Banner

---

### 5. 历史人物管理

**Q：历史人物管理是做什么的？**

#### 简单回答

用来维护历史人物信息（姓名、年代、照片、简介），并可在建筑管理中关联到具体建筑。

#### 详细回答

- **后台页面**：`ruoyi-ui/src/views/person/index.vue`
- **后端接口**：`HistoryHumanController` → `/travel/human/*`
- **主要字段**：`name`（姓名）、`date`（年代）、`photo`（照片）、`content`（简介）
- **与建筑的关联**：在建筑管理页面选择历史人物，保存为逗号分隔的 ID 字符串（`human` 字段）
- **作用**：为建筑提供历史文化人物背景信息，供小程序展示

---

### 6. VR 库管理

**Q：VR 库管理是做什么的？**

#### 简单回答

维护 VR 全景资源，建筑管理里关联 VR 后，小程序可以进入对应的全景浏览页面。

#### 详细回答

- **后台页面**：`ruoyi-ui/src/views/vr/index.vue`
- **后端服务**：`TravelVrService`
- **主要字段**：
  - `name`：VR 名称
  - `identify`：VR 标识
  - `vrCover`：封面图
  - `status`：启用状态
- **与建筑的关联**：建筑表单中选择 `vrId`
- **访问地址生成**：
  ```java
  travelVrUrl + "?type=" + travelVr.getIdentify()
  ```
- **作用**：统一管理 VR 资源，建筑按需绑定，小程序端跳转 VR 全景页

---

### 7. 识别库管理 — 原理

**Q：识别库的原理是什么？**

#### 简单回答

线下对建筑拍多角度照片录入识别库，使用百度智能云图像搜索，用户拍照后上传图片进行相似度匹配，从而识别出对应建筑。

#### 详细回答

**整体原理：**

1. 管理员上传多角度建筑照片到识别库
2. 后端调用百度智能云 `similarAddUrl` 将图片入库
3. 用户小程序拍照后，调用 `POST /travel/scanthing` 上传图片
4. 后端调用百度 `similarSearch` 进行图像搜索
5. 根据返回的 `brief.id` 反查关联建筑信息
6. 识别成功跳转成功页，失败则推荐相似建筑

**关键文件：**

- 后台页面：`ruoyi-ui/src/views/recognition/index.vue`
- 百度服务：`travel/.../service/BaiduAIService.java`
- 业务逻辑：`travel/.../service/TravelService.java`

**识别分类（tag）：**

- `1` = 景点
- `2` = 文创

---

### 8. 识别库管理 — 新增参数

**Q：新增识别库需要传什么参数？能只传图片吗？**

#### 简单回答

不能只传图片，必须同时传图片 URL 和关联建筑 ID（`moduleDetailId`），还要指定分类 tag。

#### 详细回答

**必传参数：**

| 参数 | 说明 |
|------|------|
| `url` | 图片 OSS 地址（先上传 OSS 获得） |
| `moduleDetailId` | 关联的建筑 ID（答辩中说的 model_id 即此字段） |
| `tag` | 分类：`1` 景点 / `2` 文创 |
| `filename` | 图片名称 |

**接口：** `GET /travel/backend/recognitionLibrary/storage/{tag}`

**后端额外处理：**

1. 生成雪花 ID 作为识别库记录主键
2. 将 `id`、`url` 写入百度 brief 信息
3. 保存百度返回的 `contSign`，用于后续删除和检索

**为什么不能只传图片：** 识别成功后需要知道这张图对应哪栋建筑，所以必须绑定 `moduleDetailId`。

---

### 9. 启动页管理

**Q：启动页管理做了什么？**

#### 简单回答

后台配置启动页/轮播图，上传图片并设置启用状态，小程序首页随机展示已启用的图片作为背景。

#### 详细回答

- **后台页面**：`ruoyi-ui/src/views/view/index.vue`（标签：启动页/轮播图）
- **主要功能**：
  - 上传 `pictureUrl`（走 OSS）
  - 设置 `status`（1=启用，0=停用）
- **接口**：
  - `GET /travel/backend/slideshow/list` — 列表
  - `POST /travel/backend/slideshow/addOrUpdate` — 新增/修改
  - `DELETE /travel/backend/slideshow/deleteSlideshow/{id}` — 删除
- **小程序调用**：`GET /travel/slideshow/random`，随机取一张已启用图片
- **页面提示**：「小程序首页随机展示已启用的轮播图」

---

### 10. 新增与修改弹窗区分

**Q：新增和修改的弹窗是怎么区分？**

#### 简单回答

通过表单里有没有 `id` 来区分：新增没有 id，修改有 id，提交时分别调用 add 或 update 接口。

#### 详细回答

**通用模式：**

| 操作 | id 状态 | 调用接口 |
|------|---------|----------|
| 新增 | `reset()` 后 `id` 为空 | `addXxx()` |
| 修改 | `handleUpdate(row)` 带入 `row.id` | `updateXxx()` |

**典型代码：**

```js
const request = payload.id ? updateScenic(payload) : addScenic(payload)
```

**各模块示例：**

- 建筑管理：`scenic/index.vue`
- Banner 管理：`activity/index.vue`
- 历史人物：`person/index.vue`
- 宣传视频：`doorway/video.vue`

**特殊情况 — 启动页：**

使用单一接口 `saveSlideshow(form)`，后端 `addOrUpdate` 根据有无 `id` 判断新增或修改。

**后端新增时：** 通常用雪花算法 `idWorker.nextId()` 生成主键 ID。

---

### 11. 用户、角色、菜单 — 权限分配流程

**Q：用户、角色、菜单的权限分配流程是什么？**

#### 简单回答

菜单配置权限标识，给角色分配菜单，给用户分配角色。用户登录后加载动态菜单，按钮通过权限标识控制显示。一个用户可以有多个角色。

#### 详细回答

**权限分配链路：**

```
菜单管理（配置 perms 权限标识）
    ↓
角色管理（勾选菜单 → sys_role_menu）
    ↓
用户管理（分配角色 → sys_user_role，可多角色）
    ↓
用户登录
    ↓
getInfo → 获取 roles + permissions
    ↓
getRouters → 按用户过滤菜单树 → 动态生成路由
    ↓
v-hasPermi → 控制按钮显示
    ↓
@PreAuthorize → 后端接口鉴权
```

**关键文件：**

| 层级 | 文件 |
|------|------|
| 路由守卫 | `ruoyi-ui/src/permission.js` |
| 用户状态 | `ruoyi-ui/src/store/modules/user.js` |
| 动态路由 | `ruoyi-ui/src/store/modules/permission.js` |
| 按钮指令 | `ruoyi-ui/src/directive/permission/hasPermi.js` |
| 登录接口 | `SysLoginController.java` |
| 权限计算 | `SysPermissionService.java` |

**管理员特权：** 自动拥有 `*:*:*` 全部权限和 `admin` 角色。

---

### 12. 字典管理 — 项目中的使用

**Q：字典管理在项目中哪里使用到了？**

#### 简单回答

字典用在若依系统管理模块，比如用户性别、正常停用状态、菜单显示隐藏等。旅游业务模块（建筑、Banner、VR 等）没有使用字典。

#### 详细回答

**字典管理页面：**

- 字典类型：`ruoyi-ui/src/views/system/dict/index.vue`
- 字典数据：`ruoyi-ui/src/views/system/dict/data.vue`
- 全局方法：`Vue.prototype.getDicts`（在 `main.js` 中挂载）

**项目中实际使用的字典类型：**

| 字典类型 | 使用场景 |
|----------|----------|
| `sys_user_sex` | 用户管理 — 性别 |
| `sys_normal_disable` | 用户、角色、部门、岗位、菜单 — 状态 |
| `sys_show_hide` | 菜单管理 — 显示/隐藏 |
| `sys_notice_status` / `sys_notice_type` | 通知公告 |
| `sys_job_group` / `sys_job_status` | 定时任务监控 |
| `sys_oper_type` / `sys_common_status` | 操作日志、登录日志 |
| `sys_yes_no` | 系统参数配置 |

**使用方式：**

```js
// 页面 created 中加载
this.getDicts("sys_normal_disable").then(res => {
  this.statusOptions = res.data
})

// 表格中显示标签
selectDictLabel(this.statusOptions, row.status)
```

**结合本项目：** 字典管理的是后台系统通用配置项；旅游业务数据（建筑分类、识别库分类等）走独立接口和业务表，不通过字典管理。

---

## 二、微信小程序

---

### 13. 首页动画 — 什么时候开始

**Q：首页动画什么时候开始？`loadSlideshow()` 跑完之后吗？**

#### 简单回答

首页有两层动画：加载层轮播进页即开始，1.5 秒后消失；背景平移动画等轮播图接口返回、图片加载完成后才开始。

#### 详细回答

**当前代码中没有 `loadSlideshow()` 函数**，逻辑分布在 `index.js` 和 `bg` 组件中：

| 动画类型 | 文件 | 触发时机 |
|----------|------|----------|
| 加载层（4 图轮播缩小） | `pages/index/index.js` | 进页即开始（`isLoad: true`） |
| 加载层消失 | `index.js` → `onReady()` | **1.5 秒**后 `isLoad = false` |
| 缩小动画 | `index.js` → `finish()` | 轮播到第 4 张时宽度从 250rpx 缩到 170rpx |
| 背景图获取 | `index.js` → `onLoad()` | 请求 `GET /travel/slideshow/random` |
| 背景平移 | `components/bg/bg.js` → `bindload()` | 背景图加载完成后执行 `anima()` |

**生命周期补充：**

- `onShow()` / `onHide()` 调用 `bg.resume()` / `bg.pause()`，避免页面跳转时背景动画抖动

**答辩口述建议：** 加载动画立即开始；背景动画等接口数据回来、图片加载完才开始。

---

### 14. Banner 跳转、视频播放、拍照识别

**Q：最上面 Banner 图怎么跳转？视频怎么播放？拍照识别调通了吗？**

#### 简单回答

Banner 点击后 `navigateTo` 到后台配置的小程序页面路径；视频用原生 `<video>` 组件播放；拍照识别已调通，上传图片到后端走百度图像搜索，成功进成功页，失败进推荐页。

#### 详细回答

#### A. Banner 跳转

- **页面**：`pages/rBuild/rBuild.js`
- **数据**：`GET /activ/list`，过滤 `status == 1`
- **跳转**：
  ```js
  goactivity(e) {
    wx.navigateTo({ url: "/pages" + e.currentTarget.dataset.index.url })
  }
  ```
- **链接类型**：`type=1` 内部链接，`type=2` 外部链接

#### B. 视频播放

| 页面 | 功能 | 接口 |
|------|------|------|
| `rBuild` | 首页预览前 5 条 | `GET /travelVideo/list` → `.slice(0, 5)` |
| `videoList` | 完整视频列表 | `GET /travelVideo/list` |
| `videoDetails` | 播放 + 推荐 | `GET /travelVideo/detail?id=` |

- **播放方式**：`<video src="{{museum.video}}" autoplay>`
- **视频类型**：`0` 微创 / `1` 宣传视频 / `2` 手册 / `3` 活动

#### C. 拍照识别

**入口**：`rBuild.js` → `upPicture()`

**完整流程：**

1. `wx.getSetting()` 检查相机和定位权限
2. `wx.authorize()` 或 `openSetting()` 引导授权
3. `wx.getLocation({ type: 'gcj02' })` 获取经纬度
4. `wx.chooseMedia()` 选择相册或拍照
5. Canvas 2D 压缩图片为 100×150
6. `POST /travel/scanthing` 上传（携带 `lat`、`long`）
7. 后端调用百度图像搜索 + Redis GEO 兜底
8. `resultCode == 1` → `rSuccess`；`resultCode == 2` → `rFail`（带推荐建筑）

**识别分类：** `tag=1` 景点，`tag=2` 文创

#### D. 建筑列表分类

- **页面**：`pages/buildList/buildList.js`
- **接口**：`GET /travel/backstage/selectTravelSubClassification`
- **分类结构**：全部（-1）+ 附近（-2）+ 后台子分类

---

### 15. 获取经纬度 & 用户取消授权

**Q：获取经纬度用什么方法？用户取消授权怎么办？**

#### 简单回答

用 `wx.getLocation({ type: 'gcj02' })` 获取经纬度。用户拒绝授权时，附近功能不可用并引导去设置页；拍照识别会降级，不带经纬度也能继续上传识别。

#### 详细回答

**获取方法：**

```js
wx.getLocation({ type: 'gcj02' })  // 国测局坐标系
```

**权限配置（`app.json`）：**

- `permission.scope.userLocation.desc`：授权说明文案
- `requiredPrivateInfos: ["getLocation", "chooseLocation"]`

**三种场景的处理：**

| 场景 | 文件 | 用户拒绝授权后的处理 |
|------|------|----------------------|
| 建筑列表「附近」 | `buildList.js` → `switchToNearby()` | 弹窗提示「若不授权位置，将无法使用附近功能」→ 可选 `wx.openSetting()` 重试 → **不进入附近模式** |
| 拍照识别（首次） | `rBuild.js` → `upPicture()` | `openSetting('scope.userLocation')` 引导授权 → **仍继续进入拍照流程**，经纬度可能为空 |
| 识别失败页重拍 | `rFail.js` → `ensureLocationThenUpload()` | 定位失败 → **不带 lat/long 直接上传** |

**附近功能接口：** `GET /travel/near?longitude=&latitude=&pageNum=&pageSize=`

---

### 16. 视频推介 — 三个点

**Q：视频推介是怎么做的？获取、筛选，第三个点是什么？**

#### 简单回答

三个点是：**获取**（调接口拉视频列表）、**筛选**（首页只取 5 条、过滤已发布、详情页推荐 2 条）、**播放**（详情页用 video 组件自动播放）。

#### 详细回答

| 步骤 | 说明 | 代码位置 |
|------|------|----------|
| **1. 获取** | 调用 `GET /travelVideo/list` 获取宣传视频列表；详情页调用 `GET /travelVideo/detail?id=` | `rBuild.js`、`videoList.js`、`videoDetails.js` |
| **2. 筛选** | 首页 `.slice(0, 5)` 只展示 5 条；Banner 过滤 `status==1`；详情页排除当前视频，`shuffle()` 随机后取 2 条推荐；后台 `inx` 字段控制排序 | `rBuild.js` 第 411-414 行 |
| **3. 播放** | `videoDetails.wxml` 使用原生 `<video autoplay>` 播放；`detail` 接口会增加 `count` 播放次数 | `videoDetails/videoDetails.wxml` |

**页面流转：**

```
rBuild（首页预览 5 条）
    ↓ 点击单个视频
videoDetails（播放 + 2 条推荐）
    ↓ 点击「查看更多」
videoList（完整列表）
```

---

## 三、答辩速记卡片

| # | 问题 | 简单回答关键词 |
|---|------|----------------|
| 1 | 图表截取 | `truncateLabel`，6 字 + `...` |
| 2 | 照片上传 | OSS 拿 URL → 表单提交 |
| 3 | 视频排序 | `inx` 字段，管展示顺序 |
| 4 | Banner 地址 | 小程序页面跳转路径 |
| 5 | 历史人物 | 人物档案，建筑关联 |
| 6 | VR 库 | VR 资源池，建筑绑定 vrId |
| 7 | 识别原理 | 百度图像搜索，多角度入库 |
| 8 | 识别参数 | 图片 + moduleDetailId，不能只传图 |
| 9 | 启动页 | 后台配置，小程序随机取启用图 |
| 10 | 新增/修改 | 有无 `id` 区分 |
| 11 | 权限流程 | 菜单 → 角色 → 用户，动态菜单 |
| 12 | 字典使用 | 系统模块用，业务模块不用 |
| 13 | 首页动画 | 加载层 1.5s；背景图加载后开始平移 |
| 14 | Banner/视频/识别 | 均已调通，有分类 |
| 15 | 经纬度 | `wx.getLocation`，拒绝则降级处理 |
| 16 | 视频推介 | 获取 → 筛选 → 播放 |

---

*生成时间：2026-09-23*
