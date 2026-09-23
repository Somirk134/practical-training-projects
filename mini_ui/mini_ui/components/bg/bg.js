// components/bg.js
function anima(that, pw, ph) {
    console.log("动画开始")
    let pixelRatio = 0
    let windowWidth = 0
    let windowHeight = 0
    const windowInfo = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : {}
    pixelRatio = windowInfo.pixelRatio || 2
    windowWidth = windowInfo.windowWidth || 375
    windowHeight = windowInfo.windowHeight || 667
    var left = pw / ph * windowHeight - windowWidth

    var time = 50000


    var animationCloudData = wx.createAnimation({
        duration: time, // 默认为400     动画持续时间，单位ms
    });
    an(that)
    // //动画的脚本定义必须每次都重新生成，不能放在循环外
    animationCloudData.translateX(-left).step({
        duration: time / 2
    }).translateX(0).step({
        duration: time / 2
    });
    // 更新数据
    that.setData({
        pw: pw,
        ph: ph,
        animationCloudData: animationCloudData.export(),
    })
    function an(that) {
        setTimeout(function () {
            //动画的脚本定义必须每次都重新生成，不能放在循环外
            console.log("重复")
            animationCloudData.translateX(-left).step({
                duration: time / 2
            }).translateX(0).step({
                duration: time / 2
            });
            // 更新数据
            this.setData({
                animationCloudData: animationCloudData.export(),
            })
            if (that.data.stop) {
                return
            }
            an(that)
        }.bind(that), time);
    }
}
Component({
    /**
     * 组件的属性列表
     */
    properties: {
        bgurl: String
    },

    /**s
     * 组件的初始数据
     */
    data: {
        pw: "",
        ph: "",
        animationCloudData: "",
    },

    /**
     * 组件的方法列表
     */
    methods: {
        bindload(e) {
            anima(this, e.detail.width, e.detail.height)
        },
        // 暂停动画：把背景定位到原点不再移动（用于页面 onHide，避免跳转时边缘抖动）
        pause() {
            this.setData({ stop: true })
            const reset = wx.createAnimation({ duration: 0 })
            reset.translateX(0).step()
            this.setData({ animationCloudData: reset.export() })
        },
        // 恢复动画：页面 onShow 时调用
        resume() {
            if (this.data.stop && this.data.pw && this.data.ph) {
                this.setData({ stop: false })
                anima(this, this.data.pw, this.data.ph)
            }
        }
    },



})