// pages/activi/activi.js
var app = getApp()
const api = require('../../config/api.js')
Page({

    /**
     * 页面的初始数据
     */
    data: {
        activ: [] //活动列表数据
    },

    /**
     * 生命周期函数--监听页面加载
     */
    onLoad: function() {
        var that = this
        app.wxRequest('GET',   api.activityList,   (res)   =>   {                 
            if (res.data.rows.length !== 0) {
                that.setData({

                    activ: res.data.rows
                })
            } else {
                wx.showToast({
                    title: '暂无数据',
                    icon: 'none',
                    duration: 5000
                })
            }            
        },              (err)   =>   {                  console.log(err)                       })

    },
    /**
     * 转向活动详情页
     */
    acti(e) {
        wx.navigateTo({
            url: '/pages/activityDetail/activityDetail?index=' + e.currentTarget.dataset.index,
        })
    },
    onShow: function() {

        app.globalData.play = false

    },

})