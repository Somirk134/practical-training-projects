// pages/videoDetails/videoDetails.js
let app = getApp()
const api = require('../../config/api.js')
Page({

  /**
   * 页面的初始数据
   */
  data: {
    museumList: [],
    museum: "",
    show: true
  },

  /**
   * 生命周期函数--监听页面加载
   */
  shuffle(items) {
    for (let i = items.length - 1; i >= 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      console.log(j);
      [items[j], items[i]] = [items[i], items[j]];
    }
    return items;
  },
  onLoad: function (options) {
    if (options.id) {
      this.setData({
        show: true
      })
      app.wxRequest('GET', api.videoDetail(options.id), (res) => {
        this.setData({
          museum: res.data.data
        })
        app.wxRequest('GET', api.videoList, (res) => {
          let List = [];
          for (const iterator of res.data.rows) {
            if (iterator.id != this.data.museum.id) {
              List.push(iterator)
            }
          }
          this.setData({
            museumList: this.shuffle(List).slice(0, 2)
          })
        }, (err) => {
          console.log(err)
        })
      })

    }
    if (options.idList) {
      this.setData({
        show: false
      })
      let idList = JSON.parse(options.idList)
      console.log(idList[0])
      app.wxRequest('GET', api.videoDetail(idList[0]), (res) => {
        this.setData({
          museum: res.data.data,
        })
      })
      for (const iterator of idList.slice(1)) {
        let data = this.data.museumList
        app.wxRequest('GET', api.videoDetail(iterator), (res) => {
          data.push(res.data.data)
          this.setData({
            museumList: data
          })
        })
      }
    }

  },
  // 点击视频
  gomuseum: function (e) {
    wx.navigateTo({
      url: "/pages/videoDetails/videoDetails?id=" + e.currentTarget.dataset.index,
    })
  },
  goList() {
    wx.navigateTo({
      url: "/pages/videoList/videoList"
    })
  },
  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady: function () {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function () {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide: function () {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload: function () {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh: function () {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom: function () {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage: function () {

  }
})