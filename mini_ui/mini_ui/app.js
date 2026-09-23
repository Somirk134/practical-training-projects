// app.js
const api = require('./config/api.js')

App({
  onLaunch(options) {
    const windowInfo = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : {}
    const menuButtonInfo = wx.getMenuButtonBoundingClientRect
      ? wx.getMenuButtonBoundingClientRect()
      : { top: windowInfo.statusBarHeight || 0, height: 32 }
    const statusBarHeight = windowInfo.statusBarHeight || 0
    // 自定义导航栏高度 = （胶囊距上 - 状态栏高度） * 2 + 胶囊高度 + 状态栏高度
    this.globalData.navBarHeight =
      (menuButtonInfo.top - statusBarHeight) * 2 +
      menuButtonInfo.height +
      statusBarHeight
    this.globalData.reHeight = menuButtonInfo.top
  },

  onShow() {
    this.wxRequest('POST', api.insertViews, () => {}, () => {})
  },

  /* ============================================================
   * 登录与请求封装
   * ------------------------------------------------------------
   * - ensureLogin(onToken, onError, forceRefresh)
   *     拿到一个可用 token。本地有就直接回调；没有 / 强制刷新
   *     则走 wx.login + api.wxLogin 换一个新的存起来，再回调。
   * - wxRequest(method, url, cb, errCb, data)
   *     业务通用接口；仅 401 时自动清 token 并重试一次。
   * - wxUpload(url, filePath, formData, cb, errCb)
   *     文件上传；同样仅 401 时自动重试一次，并替调用方
   *     JSON.parse 好响应体（res.data 直接是对象）。
   * - getToken(cb, errCb)
   *     只取 token，不发请求（vr 拼 H5 url 等场景使用）。
   * ============================================================ */

  ensureLogin(onToken, onError, forceRefresh = false) {
    if (!forceRefresh) {
      const cached = wx.getStorageSync('login')
      if (cached) {
        onToken(cached)
        return
      }
    }

    wx.login({
      success: (res) => {
        if (!res.code) {
          console.error('wx.login 未返回 code:', res)
          onError && onError(res)
          return
        }
        wx.request({
          url: api.wxLogin(res.code),
          method: 'GET',
          header: { 'content-type': 'application/x-www-form-urlencoded;charset=utf-8' },
          success: (r) => {
            const data = r.data && r.data.data
            if (!data || !data.token) {
              console.error('微信登录接口异常:', r)
              onError && onError(r)
              return
            }
            wx.setStorageSync('login', data.token)
            if (data.sessionKey) wx.setStorageSync('sessionKey', data.sessionKey)
            onToken(data.token)
          },
          fail: (err) => {
            console.error('微信登录请求失败:', err)
            onError && onError(err)
          }
        })
      },
      fail: (err) => {
        console.error('wx.login 调用失败:', err)
        onError && onError(err)
      }
    })
  },

  wxRequest(method, url, callback, errFun, data = {}) {
    this._sendRequest(method, url, callback, errFun, data, false)
  },

  _sendRequest(method, url, callback, errFun, data, retried) {
    this.ensureLogin((token) => {
      wx.request({
        url,
        method,
        data,
        header: {
          'content-type': 'application/x-www-form-urlencoded;charset=utf-8',
          'Authorization': token
        },
        dataType: 'json',
        success: (res) => {
          const code = res.data && res.data.code
          // 只有真正的鉴权失败才刷 token；业务错误（500、参数错等）原样回调
          if ((res.statusCode === 401 || code === 401) && !retried) {
            wx.removeStorageSync('login')
            this._sendRequest(method, url, callback, errFun, data, true)
            return
          }
          callback(res)
        },
        fail: (err) => {
          errFun && errFun(err)
        }
      })
    }, errFun)
  },

  wxUpload(url, filePath, formData, callback, errFun) {
    this._sendUpload(url, filePath, formData, callback, errFun, false)
  },

  _sendUpload(url, filePath, formData, callback, errFun, retried) {
    this.ensureLogin((token) => {
      wx.uploadFile({
        url,
        filePath,
        name: 'file',
        header: { 'Authorization': token },
        formData: formData || {},
        success: (res) => {
          let parsed = null
          try { parsed = JSON.parse(res.data) } catch (e) {}
          const code = parsed && parsed.code
          if ((res.statusCode === 401 || code === 401) && !retried) {
            wx.removeStorageSync('login')
            this._sendUpload(url, filePath, formData, callback, errFun, true)
            return
          }
          callback({ ...res, data: parsed != null ? parsed : res.data })
        },
        fail: (err) => {
          errFun && errFun(err)
        }
      })
    }, errFun)
  },

  getToken(callback, errFun) {
    this.ensureLogin(callback, errFun)
  },

  globalData: {
    userInfo: null,
    play: true,
    time: '',
    navBarHeight: 0, // 导航栏高度
    reHeight: 0      // 返回图标距顶部距离
  }
})
