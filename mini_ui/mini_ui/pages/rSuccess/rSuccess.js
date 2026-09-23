let app = getApp()
const api = require('../../config/api.js')
const myAudio = wx.createInnerAudioContext();

const RICH_STYLE = "<style>table{border-top:1px solid #ccc;border-left:1px solid #ccc;}table td,table th{border-bottom:1px solid #ccc;border-right:1px solid #ccc;padding:3px 5px;}table th{border-bottom:2px solid #ccc;text-align:center;}blockquote{display:block;border-left:8px solid #d0e5f2;padding:5px 10px;margin:10px 0;line-height:1.4;font-size:100%;background-color:#f1f1f1;}code{display:inline-block;background-color:#f1f1f1;border-radius:3px;padding:3px 5px;margin:0 3px;}pre code{display:block;}ul,ol{margin:10px 0 10px 20px;}</style>"

function normalizeRichText(text) {
  const raw = String(text || '').trim()
  if (!raw) return ''
  if (/<[a-z][\s\S]*>/i.test(raw)) return raw
  return '<p>' + raw.replace(/\n/g, '</p><p>') + '</p>'
}

function buildRichHtml(text) {
  const body = normalizeRichText(text)
  return body ? body + RICH_STYLE : ''
}

function parseVrType(vrUrl) {
  if (!vrUrl) return ''
  const match = String(vrUrl).match(/[?&]type=([^&]+)/)
  const value = match ? decodeURIComponent(match[1]) : ''
  return value && value !== 'null' ? value : ''
}

Page({

  /**
   * 页面的初始数据
   */
  data: {
    navAl: 0, //是否显示自定义导航栏
    navh: 0, //自定义导航栏是否有高度
    navBack: 1, //页面回退数
    defaultData: { title: '建筑可阅读' },
    paudio: false, //是否有音频
    paudioList: "",
    humanList: "",
    coverList: "",
    paudioindex: 0,
    isplay: false, //是否默认播放,
    succ: {}, //景点数据
    zhshow: 1, //中英文切换，1中文 2英文
    showLangSwitch: false,
    html: "",
    Enhtml: "",
    displayHtml: "",
    hasIntro: false,
    hasEnglishIntro: false,
    showVr: false,
    isShow: true,
    pullshow: false,
    autoplay: true,
    share: "", //判断是否为分享码进来的
    attid: "",
    proshow: false,
    proshow1: false,
    moduleId: "", //分类id

  },

  // 页面隐藏时关闭音频
  onHide: function () {
    myAudio.stop()
    this.setData({
      isplay: false
    })
  },



  // 详情介绍中的链接
  linktap(e) {
    if (e.detail.href.includes('.doc'))
      wx.downloadFile({
        url: e.detail.href,
        success(res) {
          wx.hideLoading()
          wx.openDocument({
            filePath: res.tempFilePath
          })
        },
        fail(err) {
          wx.hideLoading()
          wx.showModal({
            title: '失败',
            content: err.errMsg,
            showCancel: false
          })
        }
      })
    else if (e.detail.href.includes('.com')) {
      wx.navigateTo({
        url: '/pages/vr/vr?links=1',
        events: {
          link: function (data) { },
        },
        success: function (res) {
          // 通过eventChannel向被打开页面传送数据
          res.eventChannel.emit('link', {
            data: e.detail.href
          })
        }
      })
    } else if (e.detail['data-appid'])
      wx.navigateToMiniProgram({
        appId: e.detail['data-appid']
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
    var scene = options.scene
    if (scene != null) {
      this.setData({
        attid: options.scene,
        share: true
      })
    } else {
      this.setData({
        attid: options.id
      })
      if (options.share) {
        this.setData({
          share: options.share
        })
      }
    }
    var that = this

    app.wxRequest("GET", api.scenicspotDetail(that.data.attid), (res) => {
      const detail = res.data.data || res.data.result || {}
      let travelModelVideos = Array.isArray(detail.travelModelVideos) ? detail.travelModelVideos : []
      const pictureUrl = detail.pictureUrl || ""
      const backgroundCover = detail.backgroundCover || ""
      const chineseText = detail.content || detail.introduction || ""
      const englishText = detail.englishIntroduction || ""

      // 音频：优先 travelModelVideos，兜底 audioUrl
      if (travelModelVideos.length === 0 && detail.audioUrl) {
        travelModelVideos = [{
          name: detail.name || '语音导览',
          url: detail.audioUrl
        }]
      }
      if (travelModelVideos.length !== 0) {
        this.setData({
          paudioList: travelModelVideos,
          paudio: true
        })
        if (options.audioID) {
          wx.navigateTo({
            url: `/pages/audioitem/audioitem?id=${detail.id}&audioID=${options.audioID}`
          })
        } else if (travelModelVideos[0] && travelModelVideos[0].url) {
          myAudio.src = travelModelVideos[0].url
        }
      }
      this.setData({
        moduleId: detail.moduleId
      })
      if (pictureUrl && pictureUrl.split(",").length > 1) {
        detail.pictureUrl = pictureUrl.split(",")[0]
      }
      that.setData({
        succ: detail,
        showVr: !!(detail.vrId && detail.status != 0)
      })
      this.loadHumanList(detail.human)
    //顶部banner
      this.setData({
        coverList: backgroundCover ? backgroundCover.split(',') : [],
        isShow: true
      })
      this.setData({
        id: detail.id,
      })

      const article = buildRichHtml(chineseText)
      const article1 = buildRichHtml(englishText)
      const hasEnglishIntro = !!String(detail.englishIntroduction || '').trim()

      const showLangSwitch = !!(
        chineseText ||
        hasEnglishIntro ||
        detail.englishName ||
        detail.level ||
        detail.remarks ||
        detail.chineseOpenTime ||
        detail.ticket ||
        detail.phoneNumber ||
        detail.englishLevel ||
        detail.address ||
        detail.englishOpenTime ||
        detail.englishTicket
      )

      this.setData({
        html: article,
        Enhtml: article1,
        displayHtml: article,
        hasEnglishIntro,
        hasIntro: !!(article || article1),
        showLangSwitch
      })

      that.looknum(detail.id)
    }, (err) => {
      console.log(err)
    })


    // 在onCanplay里获取并设置音频时长和播放进度
    myAudio.onCanplay(() => {
      app.globalData.play = true


    });

    // 播放完成处理，按钮变一下
    myAudio.onEnded((res) => {

      this.setData({
        isplay: false
      })
    });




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
  picload() {
    console.log('show');
    this.setData({
      isShow: true
    })
  },
  //增加访问量
  looknum(id) {
    app.wxRequest("POST", api.insertScenicViews(id), (res) => { }, (err) => {
      console.log(err)
    })
  },
  goFigures(event) {
    wx.navigateTo({
      url: "/pages/figures/figures?index=" + event.currentTarget.dataset.gid,
    })
  },
  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  vr: function () {
    const succ = this.data.succ || {}
    const vrType = parseVrType(succ.vrUrl)
    if (!vrType) {
      wx.showToast({ title: '暂无VR', icon: 'none' })
      return
    }
    wx.navigateTo({
      url: `/pages/vr/vr?vrUrl=${encodeURIComponent(succ.vrUrl)}&id=${succ.id}`
    })
  },

  loadHumanList(humanStr) {
    if (!humanStr) return
    const raw = String(humanStr).trim()
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length) {
        this.setData({ humanList: parsed })
        return
      }
    } catch (error) {
      // human 字段存的是逗号分隔的人物 ID
    }
    const ids = raw.split(',').map(item => item.trim()).filter(Boolean)
    if (!ids.length) return
    app.wxRequest('GET', api.baseUrl + '/travel/human/list?pageNum=1&pageSize=500', (res) => {
      const rows = res.data.rows || []
      const idSet = new Set(ids.map(String))
      const humanList = rows.filter(item => idSet.has(String(item.id)))
      if (humanList.length) {
        this.setData({ humanList })
      }
    }, (err) => {
      console.warn('load human failed', err)
    })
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
    const zhshow = Number(event.currentTarget.dataset.gid) || 1
    const displayHtml = zhshow === 2 ? this.data.Enhtml : this.data.html
    this.setData({
      zhshow,
      displayHtml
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
})
