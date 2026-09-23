// pages/builds/builds.js
var app = getApp();
const api = require('../../config/api.js')
Page({
  /**
   * 页面的初始数据
   */
  data: {
    activ: "", //活动主题名
    isActi: true, //是否有活动
    isload: false, //拍照识别中,
    lat: '',
    long: '',
    stylelist: "",
    proshow: false,
    museumList: "",
    activity: "",
    activityshow: false,
    autoplay: true,
    item: "",
    swiperH: 0
  },

  gome() {
    app.wxRequest("GET", api.userProfile, (res) => {
      if (res.data.data.phonenumber) {
        wx.navigateTo({
          url: "/pages/mine/mine",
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
  getImageHeight: function (e) {
    let winWid = wx.getWindowInfo().windowWidth;
    let imgh = e.detail.height
    let imgw = e.detail.width
    let myH = winWid * (imgh / imgw);
    if (this.data.swiperH < myH) {
      this.setData({
        swiperH: myH
      })
    }
  },
  goactivity: function (e) {
    console.log(e)
    wx.navigateTo({
      url: "/pages" + e.currentTarget.dataset.index.url,
    })
  },
  // 点击视频
  gomuseum: function (e) {
    wx.navigateTo({
      url: "/pages/videoDetails/videoDetails?id=" + e.currentTarget.dataset.index,
    })
  },
  //视频列表
  gomuseumList: function (e) {
    wx.navigateTo({
      url: "/pages/videoList/videoList"
    })
  },
  nosumbit() {
    this.setData({
      proshow: false
    })
  },
  nosumbit1() {
    this.setData({
      activityshow: false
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
            that.gome()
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
  onShareAppMessage: function () {
    return {
      title: '建筑可阅读',
      path: 'pages/rBuild/rBuild', // 显示的页面
      // imageUrl: "自定义分享封面地址",
      success: function (res) {
        // 转发成功
      },
      fail: function (res) {
        // 转发失败
      }
    }
  },
  openSetting(scope) {
    if (scope == "scope.userLocation") {
      var text = '为了更好的体验，需要获取您的地理位置信息权限'
    } else if (scope == "scope.camera") {
      var text = '请先授权获取摄像头权限'

    }
    let promise = new Promise((resolve, reject) => {
      wx.showModal({
        title: '授权',
        content: text,
        success(res) {
          if (res.confirm) {
            wx.openSetting({
              success(res) {
                if (res.authSetting[scope]) { // 用户打开了授权开关
                  resolve(true)
                } else { // 用户没有打开授权开关， 继续打开设置页面
                }
              },
              fail(res) {
                console.log(res)
              }
            })
          } else if (res.cancel) {}
        }
      })
    })
    return promise;
  },
  // 转向活动列表
  acti() {
    wx.navigateTo({
      url: '/pages/activity/activity',
    })
  },
  // 拍照
  upPicture: function () {
    const that = this

    function authCame(res) {

      if (res.authSetting['scope.camera']) {
        // 用户已经授权
        picture()
      } else {
        // 用户还没有授权，向用户发起授权请求
        wx.authorize({
          scope: 'scope.camera',
          success() { // 用户同意授权
            picture()
          },
          fail() { // 用户不同意授权

            that.openSetting('scope.camera')
          }
        })
      }
    }
    wx.getSetting({
      success: res => {
        var resc = res
        if (res.authSetting['scope.userLocation']) {
          // 用户已经授权
          wx.getLocation({
            type: 'gcj02',
            success(res) {
              that.setData({
                lat: res.latitude,
                long: res.longitude
              })
              authCame(resc)
            }
          })
        } else {
          // 用户还没有授权，向用户发起授权请求
          wx.authorize({
            scope: 'scope.userLocation',
            success() { // 用户同意授权
              wx.getLocation({
                type: 'gcj02',
                success(res) {
                  that.setData({
                    lat: res.latitude,
                    long: res.longitude
                  })
                  authCame(resc)
                }
              })
            },
            fail() { // 用户不同意授权
              that.openSetting('scope.userLocation')
              authCame(resc)


            }
          })
        }
      },
      fail: res => {
        console.log('获取用户授权信息失败')
      }
    })

    function picture() {
      wx.chooseMedia({
        sourceType: ['album', 'camera'],
        success: function (res) {
          that.setData({
            isload: true
          })
          console.log(res)
          that.getCanvasImg(res.tempFiles);
        },
      })
    }




  },
  // 压缩图片（Canvas 2D 新接口）
  // 兼容两种入参：字符串数组（旧 chooseImage）或对象数组（新 chooseMedia 的 tempFiles）
  getCanvasImg(tempFilePaths) {
    const that = this
    const targetW = 100
    const targetH = 150

    const first = tempFilePaths && tempFilePaths[0]
    let srcPath = typeof first === 'string' ? first : (first && first.tempFilePath)
    // 强制转字符串，避免拿到 number / 其它类型导致 image.src 内部 indexOf 报错
    srcPath = srcPath ? String(srcPath) : ''
    console.log('[getCanvasImg] 入参=', tempFilePaths, '解析路径=', srcPath, '类型=', typeof srcPath)
    if (!srcPath) {
      console.error('getCanvasImg: 拿不到图片路径', tempFilePaths)
      return
    }

    wx.createSelectorQuery()
      .in(this)
      .select('#attendCanvasId')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          console.error('未找到 canvas 节点，请检查 wxml 中 <canvas type="2d" id="attendCanvasId" />')
          return
        }
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')

        // 按设备像素比设置画布物理尺寸，避免图片模糊
        const dpr = (wx.getWindowInfo && wx.getWindowInfo().pixelRatio) || 2
        canvas.width = targetW * dpr
        canvas.height = targetH * dpr
        ctx.scale(dpr, dpr)

        // 加载本地临时图片到 canvas
        const img = canvas.createImage()
        img.onload = () => {
          ctx.clearRect(0, 0, targetW, targetH)
          ctx.drawImage(img, 0, 0, targetW, targetH)

          wx.canvasToTempFilePath({
            canvas: canvas,
            x: 0,
            y: 0,
            width: targetW,
            height: targetH,
            destWidth: targetW * dpr,
            destHeight: targetH * dpr,
            success: (r) => {
              that.uploadCanvasImg(r.tempFilePath)
            },
            fail: (e) => {
              console.log('canvasToTempFilePath fail:', e)
            }
          })
        }
        img.onerror = (e) => {
          console.error('canvas 加载图片失败:', e)
        }
        img.src = srcPath
      })
  },
  uploadCanvasImg(tempFilePath) {
    const that = this
    app.wxUpload(api.scanThing, tempFilePath, {
      lat: that.data.lat,
      long: that.data.long
    }, (res) => {
      that.setData({ isload: false })
      const rdata = res.data && res.data.data
      if (!rdata) {
        console.log('识别响应异常:', res)
        return
      }
      if (rdata.resultCode == 1) {
        const sp = rdata.travelScenicSpot
        if (sp && sp.pictureUrl && sp.pictureUrl.indexOf(',') > -1) {
          sp.pictureUrl = sp.pictureUrl.split(',')[0]
        }
        wx.navigateTo({ url: '/pages/rSuccess/rSuccess?id=' + sp.id })
      } else {
        const recs = rdata.recommendTravelScenicSpots || []
        recs.forEach((it) => {
          if (it.pictureUrl && it.pictureUrl.indexOf(',') > -1) {
            it.pictureUrl = it.pictureUrl.split(',')[0]
          }
        })
        wx.navigateTo({
          url: '/pages/rFail/rFail',
          success: (n) => n.eventChannel.emit('item', { data: rdata })
        })
      }
    }, (err) => {
      that.setData({ isload: false })
      console.log('识别上传失败:', err)
    })
  },
  onShow: function () {

    app.globalData.play = false

  },
  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function (options) {
    wx.getWindowInfo({
      success: function (res) {
        console.log(res)
        if (res.screenHeight > 800) {
          that.setData({
            stylelist: 'bottoms'
          })
        }
      }
    });
    let that = this


    app.wxRequest('GET', api.coverPicture(0), (res) => {
      this.setData({
        rpic: res.data.data
      })


    }, (err) => {
      console.log(err)
    })
    app.wxRequest('GET', api.coverPicture(1), (res) => {
      this.setData({
        rlist: res.data.data
      })


    }, (err) => {
      console.log(err)
    })
    app.wxRequest('GET', api.activityList, (res) => {
      if (res.data.rows.length !== 0) {
        this.setData({

          activ: res.data.rows[0].name
        })
      } else {
        this.setData({

          isActi: false
        })
      }
    }, (err) => {
      console.log(err)
    })
    app.wxRequest('GET', api.videoList, (res) => {
      this.setData({
        museumList: res.data.rows.slice(0, 5)
      })

    }, (err) => {
      console.log(err)
    })


    app.wxRequest('GET', api.activList, (res) => {
      let data = res.data.data
      this.setData({
        activity: data.filter((item) => item.status == 1)
      })
      console.log(this.data.activity)
    }, (err) => {
      console.log(err)
    })
  },
  /**
   * 进入景点列表
   */
  intoRead: function () {
    wx.navigateTo({
      url: "/pages/buildList/buildList",
    })
  },

})