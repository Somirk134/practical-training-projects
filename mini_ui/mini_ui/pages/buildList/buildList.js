// pages/buildList/buildList.js
const app = getApp()
const api = require('../../config/api.js')

Page({
  data: {
    // 列表
    list: [],
    total: 0,
    page: 1,
    pageSize: 6,
    hasMore: true,

    // UI 状态
    isLoad: true,        // 全屏加载遮罩（切类别时）
    loading: false,      // 列表分页加载中
    keyword: '',         // 搜索关键字
    isNearby: false,     // 是否在"附近"模式（用于显示距离）

    // 分类
    categories: [],      // [{id, name}, ...]
    activeIndex: 0,
    typeId: -1,

    // 定位
    lat: '',
    long: ''
  },

  // 请求序号：用于丢弃过期请求结果，避免快速切类别时数据错乱
  reqSeq: 0,

  /* ============ 生命周期 ============ */
  onLoad() {
    this.loadCategories()
  },

  onShow() {
    app.globalData.play = false
  },

  onShareAppMessage() {
    return {
      title: '建筑可阅读',
      path: 'pages/buildList/buildList'
    }
  },

  /* ============ 数据加载 ============ */

  // 加载分类
  loadCategories() {
    app.wxRequest('GET', api.subClassification, (res) => {
      const remote = (res.data && res.data.data) || []
      const cats = [
        { id: -1, name: '全部' },
        { id: -2, name: '附近' },
        ...remote
      ]
      this.setData({
        categories: cats,
        activeIndex: 0,
        typeId: -1
      })
      this.fetchList(true)
    }, (err) => {
      console.error('加载分类失败', err)
      this.setData({ isLoad: false })
    })
  },

  /**
   * 列表拉取的唯一入口，所有数据源（全部 / 分类 / 附近 / 搜索）都走这里。
   *
   * @param {boolean} reset
   *   - true：重置加载（切分类、搜索、清空搜索时调用）
   *           会先清空列表、把页码归 1、显示全屏遮罩 isLoad
   *   - false：上拉加载下一页（onScrollBottom 调用），保留现有列表往后拼接
   *
   * 这里要解决三个核心问题：
   *   ① 谁来防止"快速切分类导致旧请求覆盖新数据"——靠 reqSeq 计数器
   *   ② 谁来防止"短时间内重复触发请求"——靠 loading 标志位
   *   ③ 谁来知道"已经没有下一页了"——靠 hasMore 标志位
   */
  fetchList(reset = false) {
    // ===== 第 1 步：重置状态（只在 reset=true 时执行） =====
    // 切分类 / 重新搜索时，必须把列表清空、页码归 1、hasMore 重新开放为 true。
    // 否则下面的 "if (!hasMore) return" 守卫会立刻拦截，新的列表永远拉不回来。
    if (reset) {
      this.setData({
        list: [],
        page: 1,
        hasMore: true,
        isLoad: true,   // 全屏遮罩，让用户感知"切换中"
        total: 0
      })
    }

    // ===== 第 2 步：两道守卫，避免重复请求 / 无效请求 =====
    // loading=true 说明上一次请求还没回来，再发只会加重后端负担、扰乱列表顺序
    // hasMore=false 说明已经全部拉完，再发是浪费
    if (this.data.loading || !this.data.hasMore) return

    // ===== 第 3 步：分配请求序号（竞态保护的关键） =====
    // reqSeq 是 Page 实例属性（不是 data），每次请求自增 1。
    // 把当前序号 snapshot 在局部变量 seq 里，等响应回来时比对：
    //   - 如果 seq === this.reqSeq → 是最新请求的响应，正常处理
    //   - 如果 seq !== this.reqSeq → 用户已经切到别的分类/搜索词了，此响应过期，丢弃
    // 这一招比"清空 list 再请求"更可靠：如果一秒内点了 3 个分类，前两个的响应
    // 即使先后乱序回来也都会被丢弃，只有第 3 个的响应能 setData。
    const seq = ++this.reqSeq

    // 标记进入加载状态，触发底部"加载中..."提示
    this.setData({ loading: true })

    // ===== 第 4 步：根据当前状态决定调哪个接口 =====
    // 优先级：搜索关键字 > 附近 > 全部 > 按分类
    // 这个优先级保证了"用户在分类页输入了关键字搜索"时走的是搜索接口，
    // 而不是混合走"分类 + 关键字"——目前后端搜索接口本身没分类过滤。
    const { typeId, page, pageSize, keyword, lat, long } = this.data
    let url
    let isSearch = false  // 标记是否走搜索接口，下面解析响应格式时要用

    if (keyword) {
      url = api.scenicSearch(keyword)
      isSearch = true
    } else if (typeId === -2) {
      // 附近：依赖 lat/long，由 switchToNearby 提前拿到位置后填到 data 里
      url = api.scenicNear(long, lat, page, pageSize)
    } else if (typeId === -1) {
      // 全部：不带分类参数
      url = api.scenicspotListPaged(page, pageSize)
    } else {
      // 具体分类
      url = api.scenicByClassification(typeId, page, pageSize)
    }

    // ===== 第 5 步：发起请求 =====
    app.wxRequest('GET', url, (res) => {
      // -- 5.1 竞态拦截：响应回来时，序号已经不是最新的 → 直接丢弃 --
      // 注意：这里 return 之前不重置 loading，原因是 loading 会被"最新那次请求"自己管理；
      //      过期响应不应该越权把 loading 关掉，否则会把最新请求的"加载中"状态意外解除。
      if (seq !== this.reqSeq) return

      // -- 5.2 解析响应：搜索接口和分页接口的字段不一样 --
      // 列表接口（rows + total）：分页返回，total 是总条数
      // 搜索接口（data 是完整数组）：一次性返回所有匹配，没有 total 概念，
      //                              所以用 rows.length 顶替 total，保证 hasMore 计算逻辑统一
      const rows = isSearch
        ? ((res.data && res.data.data) || [])
        : ((res.data && res.data.rows) || [])
      const total = isSearch
        ? rows.length
        : ((res.data && res.data.total) || 0)

      // -- 5.3 数据清洗：pictureUrl 后端可能返回 "a.jpg,b.jpg,c.jpg" 多张，前端只展示首张 --
      const cleaned = rows.map(item => ({
        ...item,
        pictureUrl: (item.pictureUrl || '').split(',')[0]
      }))

      // -- 5.4 合并列表 + 推进分页 + 计算 hasMore --
      // merged：旧列表 + 新一页数据。reset=true 时 list 已经被清空了，所以等价于直接赋值
      // page+1：为下一次上拉加载准备页码
      // hasMore：累计已加载条数 < 总条数 → 还有下一页
      const merged = this.data.list.concat(cleaned)
      this.setData({
        list: merged,
        total,
        page: page + 1,
        hasMore: merged.length < total,
        loading: false,
        isLoad: false,
        // isNearby 控制卡片上是否显示 distance 字段
        // 只有"在附近模式且没在搜索"时才显示距离（搜索结果不带 distance）
        isNearby: typeId === -2 && !keyword
      })
    }, (err) => {
      // 失败也要做竞态拦截，避免过期的失败响应把最新请求的 loading 状态破坏
      if (seq !== this.reqSeq) return
      this.setData({ loading: false, isLoad: false })
      console.error('拉列表失败', err)
    })
  },

  /* ============ 搜索 ============ */
  onSearchInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  doSearch() {
    this.fetchList(true)
  },

  clearSearch() {
    this.setData({ keyword: '' })
    this.fetchList(true)
  },

  /* ============ 分类切换 ============ */
  switchCategory(e) {
    const index = e.currentTarget.dataset.index
    const cat = this.data.categories[index]
    if (!cat) return

    if (cat.id === -2) {
      // "附近"需要先拿定位
      this.switchToNearby(index)
      return
    }

    this.setData({
      activeIndex: index,
      typeId: cat.id,
      keyword: ''
    })
    this.fetchList(true)
  },

  switchToNearby(index) {
    const doSwitch = (lat, long) => {
      this.setData({
        activeIndex: index,
        typeId: -2,
        keyword: '',
        lat,
        long
      })
      this.fetchList(true)
    }

    wx.getLocation({
      type: 'gcj02',
      success: (res) => doSwitch(res.latitude, res.longitude),
      fail: () => {
        wx.showModal({
          title: '提示',
          content: '若不授权位置，将无法使用"附近"功能',
          confirmText: '去授权',
          confirmColor: '#ad8c59',
          success: (r) => {
            if (r.confirm) {
              wx.openSetting({
                success: () => {
                  wx.getLocation({
                    type: 'gcj02',
                    success: (res) => doSwitch(res.latitude, res.longitude)
                  })
                }
              })
            }
          }
        })
      }
    })
  },

  /* ============ 列表滚动 ============ */
  onScrollBottom() {
    this.fetchList(false)
  },

  /* ============ 跳转详情 ============ */
  gotoDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/rSuccess/rSuccess?id=${id}`
    })
  }
})
