// pages/rFail/rFail.js
const app = getApp()
const api = require('../../config/api.js')

Page({
    data: {
        list: [],
        imgWidth: 0,
        imgHeight: 0,
        note: [],
        navBack: 1,
        isload: false,
        lat: '',
        long: '',
        defaultData: { title: '建筑可阅读' }
    },

    onShow() {
        app.globalData.play = false
    },

    upPicture() {
        const that = this
        wx.chooseMedia({
            sourceType: ['camera'],
            success(res) {
                that.setData({ isload: true })
                that.getCanvasImg(res.tempFiles)
            }
        })
    },

    // 压缩图片（Canvas 2D 新接口）。兼容字符串数组或 chooseMedia 的 tempFiles
    getCanvasImg(tempFilePaths) {
        const that = this
        const targetW = 300
        const targetH = 150

        const first = tempFilePaths && tempFilePaths[0]
        let srcPath = typeof first === 'string' ? first : (first && first.tempFilePath)
        srcPath = srcPath ? String(srcPath) : ''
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
                    console.error('未找到 canvas 节点')
                    return
                }
                const canvas = res[0].node
                const ctx = canvas.getContext('2d')
                const dpr = (wx.getWindowInfo && wx.getWindowInfo().pixelRatio) || 2
                canvas.width = targetW * dpr
                canvas.height = targetH * dpr
                ctx.scale(dpr, dpr)

                const img = canvas.createImage()
                img.onload = () => {
                    ctx.clearRect(0, 0, targetW, targetH)
                    ctx.drawImage(img, 0, 0, targetW, targetH)
                    wx.canvasToTempFilePath({
                        canvas,
                        x: 0,
                        y: 0,
                        width: targetW,
                        height: targetH,
                        destWidth: targetW * dpr,
                        destHeight: targetH * dpr,
                        success: (r) => that.ensureLocationThenUpload(r.tempFilePath),
                        fail: (e) => console.log('canvasToTempFilePath fail:', e)
                    })
                }
                img.onerror = (e) => console.error('canvas 加载图片失败:', e)
                img.src = srcPath
            })
    },

    // 拿定位再上传；定位失败也继续上传
    ensureLocationThenUpload(tempFilePath) {
        const that = this
        const tryGetLocation = () => {
            wx.getLocation({
                type: 'gcj02',
                success: (r) => {
                    that.setData({ lat: r.latitude, long: r.longitude })
                    that.uploadCanvasImg(tempFilePath)
                },
                fail: () => that.uploadCanvasImg(tempFilePath)
            })
        }
        wx.getSetting({
            success: (res) => {
                if (res.authSetting['scope.userLocation']) {
                    tryGetLocation()
                } else {
                    wx.authorize({
                        scope: 'scope.userLocation',
                        success: tryGetLocation,
                        fail: () => that.uploadCanvasImg(tempFilePath)
                    })
                }
            },
            fail: () => that.uploadCanvasImg(tempFilePath)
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

    onLoad() {
        const that = this
        const eventChannel = this.getOpenerEventChannel()
        
        eventChannel.on('item', (res) => {
          console.log(res)
            that.setData({
                reimg: res.data.recommendTravelScenicSpots[0].pictureUrl,
                retitle: res.data.recommendTravelScenicSpots[0].name,
                id: res.data.recommendTravelScenicSpots[0].id,
                note: res.data.recommendTravelScenicSpots.slice(1)
            })
            app.globalData.time = new Date().getTime()
        })
    },

    read(e) {
        wx.navigateTo({
            url: '/pages/rSuccess/rSuccess?id=' + e.currentTarget.dataset.index
        })
    }
})
