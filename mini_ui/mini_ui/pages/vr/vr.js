// pages/vr/vr.js
const app = getApp()
const api = require('../../config/api.js')
const env = require('../../config/env.js')
const vrBaseUrl = env.vrBaseUrl

function formatVrType(type) {
  if (!type) return ''
  const raw = decodeURIComponent(String(type))
  if (raw.startsWith('v')) return raw
  if (/^\d+$/.test(raw)) return 'v' + raw
  return raw
}

function buildVrPageUrl(options, token) {
  const id = options.id || ''
  const tokenPart = token ? `&token=${encodeURIComponent(token)}` : ''
  const idPart = id ? `&id=${id}` : ''

  if (options.vrUrl) {
    const base = decodeURIComponent(options.vrUrl)
    const sep = base.includes('?') ? '&' : '?'
    return `${base}${sep}${idPart.slice(1)}${tokenPart}`
  }

  const type = formatVrType(options.type)
  if (!type) return ''
  return `${vrBaseUrl}?type=${encodeURIComponent(type)}${idPart}${tokenPart}`
}

Page({
  data: {
    type: '',
    id: '',
    url: ''
  },

  onLoad(options) {
    const that = this

    if (options.id) {
      app.wxRequest('POST', api.insertVrViews(options.id), () => {}, (err) => {
        console.log(err)
      })
    }

    app.getToken((token) => {
      const url = buildVrPageUrl(options, token)
      if (!url) {
        wx.showToast({ title: 'VR参数缺失', icon: 'none' })
        return
      }
      console.log('vr url:', url)
      that.setData({ url })
    }, (err) => {
      console.error('获取 token 失败', err)
      wx.showToast({ title: '登录失败，无法打开VR', icon: 'none' })
    })
  }
})
