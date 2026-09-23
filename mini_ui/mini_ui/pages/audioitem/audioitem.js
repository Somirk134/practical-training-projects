var myAudio
const app = getApp()
const api = require('../../config/api.js')
var audioAnimation;
Page({
  data: {
    duration: 0,
    currentTime: 0,
    percent: 0,
    reHeight: app.globalData.reHeight,
    animationCloudData: "",
    animationgan: "",
    isplay: false,
    succ: "",
    audiolist: "",
    audioAnimation: null,
    //音乐是不是开始
    music_on: true,
    //音乐是不是在播放
    music_playing: false,

  },
  // 页面隐藏时关闭音频
  onHide: function () {
    myAudio.pause()
  },
  onLoad: function (options) {
    myAudio = wx.createInnerAudioContext();
    app.wxRequest("GET", api.scenicspotDetail(options.id), (res) => {
      this.setData({
        succ: res.data.data
      })
      let audiolist
      if (res.data.data.travelModelVideos.length != 0) {
        for (let item in res.data.data.travelModelVideos) {
          if (res.data.data.travelModelVideos[item].id == options.audioID) {
            audiolist = res.data.data.travelModelVideos[item];
            break;
          }
        }
        this.setData({
          audiolist: audiolist
        })
        myAudio.src = audiolist.url
        myAudio.loop = true
        myAudio.play()
        setTimeout(() => {
          myAudio.currentTime
          myAudio.onTimeUpdate(() => {
            let duration = parseInt(myAudio.duration)
            let currentTime = parseInt(myAudio.currentTime)
            let percent = (currentTime / duration).toFixed(2) * 100
            let C_m = parseInt(currentTime / 60) > 9 ? parseInt(currentTime / 60) : '0' + parseInt(currentTime / 60)
            let D_m = parseInt(duration / 60) > 9 ? parseInt(duration / 60) : '0' + parseInt(duration / 60)
            let C_ss = currentTime % 60 > 9 ? currentTime % 60 : '0' + currentTime % 60
            let D_ss = duration % 60 > 9 ? duration % 60 : '0' + duration % 60
            this.setData({
              currentTime: C_m + ':' + C_ss,
              duration: D_m + ':' + D_ss,
              percent: percent
            })
          })
        }, 500)
        myAudio.onSeeking(() => {
          myAudio.currentTime
        })
        myAudio.onPause(() => {
          console.log("暂停")
          this.setData({
            isplay: false
          })
          this.pauseMusic()
        })
        myAudio.onPlay(() => {
          console.log("播放")
          this.playMusic()
          this.setData({
            isplay: true
          })

        })
      }
    })
  },

  //播放事件
  playMusic: function () {
    this.data.music_on = true;
    this.data.music_playing = true;
    //图片添加css样式，旋转样式
    this.setData({
      music_on: this.data.music_on,
      music_playing: this.data.music_playing
    })
  },

  //暂停事件
  pauseMusic: function () {
    console.log("暂停事件")
    this.data.music_on = true;
    this.data.music_playing = false;
    this.setData({
      music_on: this.data.music_on,
      music_playing: this.data.music_playing
    })
  },

  //清除定时器
  onUnload: function () {
    myAudio.stop()
  },
  close() {
    wx.navigateBack({
      delta: 1,
    })
  },
  mypausePay() {
    if (this.data.isplay) {
      myAudio.pause()
    } else {
      myAudio.play()
    }
  },
})