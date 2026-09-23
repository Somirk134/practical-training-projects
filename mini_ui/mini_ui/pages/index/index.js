const app = getApp()
const api = require('../../config/api.js')
Page({
    data: {
        searchList: [],
        aniP: ["../../assets/icon/1.jpg", "../../assets/icon/2.jpg", "../../assets/icon/3.jpg", "../../assets/icon/4.jpg"], //加载层图片
        bgurl: '',
        autoplay: true, //轮播图自动循环
        wid: 250, //轮播图宽度
        hei: 250,
        isLoad: true, //首页是否渲染完成
        isshow: false,
    },
    onReady() {
        setTimeout(() => {
            this.setData({
                isLoad: false
            })
        }, 1500)
    },
    onShareAppMessage: function () {
        return {
            title: '建筑可阅读1',
            path: 'pages/index/index', // 显示的页面
            // imageUrl: "自定义分享封面地址",
            success: function (res) {
                // 转发成功
            },
            fail: function (res) {
                // 转发失败
            }
        }
    },
    onLoad() {
      var that = this
      // 请求背景图
      app.wxRequest("GET", api.slideshow, (res) => {
          that.setData({
              bgurl: res.data.data.pictureUrl
          })
      }, (err) => {
          console.log(err)
      })
    },
    onShow() {
      // 回到 index 时恢复背景动画
      const bg = this.selectComponent('#bg')
      if (bg && bg.resume) bg.resume()
    },
    onHide() {
      // 离开 index 时暂停背景动画，避免跳转时边缘看到背景在动产生抖动
      const bg = this.selectComponent('#bg')
      if (bg && bg.pause) bg.pause()
    },
    onUnload() {
      const bg = this.selectComponent('#bg')
      if (bg && bg.pause) bg.pause()
    },
    // 轮播图每移动一个单位触发
    finish(e) {
        if (e.detail.current >= 3) {
            this.setData({
                autoplay: false,

                wid: this.data.wid - 4,
                hei: this.data.hei - 4

            })

            setTimeout(() => {
                var inter = setInterval(() => {
                    if (this.data.wid <= 170) {
                        clearInterval(inter)
                    }
                    this.setData({
                        wid: this.data.wid - 4,
                        hei: this.data.hei - 4
                    })
                }, 3)
            }, 400)

        }
    },


    handleItemTap()  {
      wx.navigateTo({
          url: '/pages/rBuild/rBuild',
      })
  },

  listtap() {
    this.handleItemTap()
  },

   // 进入建筑列表
    acti() {
        wx.navigateTo({
            url: '/pages/buildList/buildList',
        })
    },



})