let app = getApp()
const api = require('../../config/api.js')
const myAudio = wx.createInnerAudioContext();


Page({

  /**
   * 页面的初始数据
   */
  data: {
    coverList: [],
    navAl: 0, //是否显示自定义导航栏
    navh: 0, //自定义导航栏是否有高度
    navBack: 1, //页面回退数
    lay: true, //视频阴影层
    isShow: true,
    succ: {}, //景点数据
    id: "",
    html: ""
  },

  goapp() {
    app.wxRequest("GET", api.userProfile, (res) => {
      if (res.data.data.phonenumber) {
        // app.wxRequest("GET", api.baseUrl + "/userpeo/list", (res) => {
        //     console.log(res)
        // }, (err) => {
        //     console.log(err)
        // })
        wx.navigateTo({
          url: `/pages/appointment/appointment?id=${this.data.id}`,
        })
      } else {
        this.setData({
          proshow: true
        })
      }
    }, (err) => {
      console.log(err)
    })
  },
  // 页面滚动监听
  onPageScroll: function (e) {
    if (e.scrollTop > 22) {
      this.setData({
        navAl: 1
      })
    } else {
      this.setData({
        navAl: 0
      })
    }
  },
  onLoad: function (options) {
    let that = this
    app.wxRequest("GET", api.scenicspotDetail(options.index), (res) => {
      const detail = res.data.data || {}

      that.setData({
        succ: detail
      })
      if (detail.human) {
        try {
          this.setData({
            humanList: JSON.parse(detail.human),
          })
        } catch (error) {
          console.warn('human parse failed', error, detail.human)
        }
      }
      this.setData({
        coverList: detail.backgroundCover ? detail.backgroundCover.split(',') : [],
      })
      this.setData({
        id: detail.id,
        isAppointment: detail.isAppointment,
      })
      var article = detail.content + "<style>table{border-top:1px solid #ccc;border-left:1px solid #ccc;}table td,table th{border-bottom:1px solid #ccc;border-right:1px solid #ccc;padding:3px 5px;}table th{border-bottom:2px solid #ccc;text-align:center;}blockquote{display:block;border-left:8px solid #d0e5f2;padding:5px 10px;margin:10px 0;line-height:1.4;font-size:100%;background-color:#f1f1f1;}/*code样式*/code{display:inline-block;*display:inline;*zoom:1;background-color:#f1f1f1;border-radius:3px;padding:3px 5px;margin:0 3px;}pre code{display:block;}/*ulol样式*/ul,ol{margin:10px 0 10px 20px;}</style>"
      this.setData({
        html: article
      })

      that.looknum(detail.id)
    }, (err) => {
      console.log(err)
    })



  },
  onShow: function (options) {
    if (this.data.pullshow) {
      this.play()
    }
  },
  // },
  onShareAppMessage: function () {
    return {
      title: '建筑可阅读',
      path: 'pages/rSuccess/rSuccess?index=' + this.data.attid + '&share=true', // 显示的页面
      // imageUrl: "自定义分享封面地址",
      success: function (res) {
        // 转发成功
      },
      fail: function (res) {
        // 转发失败
      }

    }
  },

  //增加访问量
  looknum(id) {
    app.wxRequest("POST", api.insertScenicViews(id), (res) => { }, (err) => {
      console.log(err)
    })
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  vr: function () {
    var that = this
    wx.navigateTo({
      url: "/pages/vr/vr?type=" + that.data.succ.vrUrl.match(/\d+$/)[0] + "&id=" + that.data.succ.id
    })

  },
  gomuseum() {
    console.log(this.data.travelVideoList)

    if (!Array.isArray(this.data.travelVideoList) || this.data.travelVideoList.length === 0) {
      return
    }

    if (this.data.travelVideoList.length == 1) {
      wx.navigateTo({
        url: "/pages/videoDetails/videoDetails?id=" + this.data.travelVideoList[0].id,
      })
    } else {
      let data = []
      for (const iterator of this.data.travelVideoList) {
        data.push(iterator.id)
      }
      console.log(data)
      wx.navigateTo({
        url: "/pages/videoDetails/videoDetails?idList=" + JSON.stringify(data),
      })
    }

  },
  changepaudio(event) {
    this.setData({
      paudioindex: event.currentTarget.dataset.gid
    })
    myAudio.src = this.data.paudioList[event.currentTarget.dataset.gid].url;
    this.play()
  },
  // 播放音频
  play: function () {
    let inter = setInterval(() => {
      console.log(app.globalData.play)
      if (!app.globalData.play) {
        clearInterval(inter);

        myAudio.stop()

      }
    }, 1000);


    myAudio.play();

    this.setData({
      isplay: true
    });

    //进度条变化

  },
  // 暂停音频
  stop: function () {
    myAudio.pause();
    this.setData({
      isplay: false
    });
  },
  pullbottom() {
    this.setData({
      pullshow: true
    });
    if (!this.data.isplay) {
      this.play()
    }

  },
  offpull() {
    this.setData({
      pullshow: false
    });
  },
  //中英文切换
  changezh(event) {
    this.setData({
      zhshow: event.currentTarget.dataset.gid
    })
  },
  reback() {

    wx.navigateBack({

      url: '/pages/buildList/buildList',
    })
  },
  // 播放视频
  vidbtn() {
    this.setData({
      lay: false
    })
    var videoC = wx.createVideoContext("videos")
    videoC.play()
  },
  // 结束视频
  vidend() {
    this.setData({
      lay: true
    })
  },
  goFigures(event) {
    wx.navigateTo({
      url: "/pages/figures/figures?index=" + event.currentTarget.dataset.gid,
    })
  },
  mymap() {
    if (!this.data.succ['longitude']) {
      return
    }
    var latlng = this.data.succ['longitude'].split(",")
    wx.openLocation({
      latitude: Number(latlng[0]),
      longitude: Number(latlng[1]),
      scale: 18
    })
  },
  goindex() {
    wx.navigateTo({
      url: "/pages/index/index",
    })
  },
  nosumbit() {
    this.setData({
      proshow: false
    })
  },
  getPhoneNumber(res) {
    let that = this
    wx.getStorage({
      key: 'sessionKey',
      success: function (res1) {
        let sessionKey = res1.data;
        app.wxRequest('POST', api.wxPhone, (res) => {
          if (res.data.code == 200) {
            that.goapp()
          }
        }, (err) => {
          console.log(err)
        }, {
          sessionKey: sessionKey,
          iv: res.detail.iv,
          encryptedData: res.detail.encryptedData,
        })
      },
      fail: function (err) {
        console.log(err)
      }
    })
  },
  getPhoneNumber1(res) {
    let that = this
    wx.getStorage({
      key: 'sessionKey',
      success: function (res1) {
        let sessionKey = res1.data;
        app.wxRequest('POST', api.wxPhone, (res) => {
          if (res.data.code == 200) {
            that.goactivity()
          }
        }, (err) => {
          console.log(err)
        }, {
          sessionKey: sessionKey,
          iv: res.detail.iv,
          encryptedData: res.detail.encryptedData,
        })
      },
      fail: function (err) {
        console.log(err)
      }
    })
  },
})
