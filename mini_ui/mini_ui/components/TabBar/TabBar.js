const app = getApp()
Component({
    properties: {
        // defaultData（父页面传递的数据-就是引用组件的页面）
        defaultData: {
            type: Object,
            value: {
                title: "我是默认标题"
            },
            observer: function (newVal, oldVal) {}
        },

        navAl: {
            type: Number,
            value: 1,
            observer: function (newVal, oldVal) {}
        },
        navh: {
            type: Number,
            value: 1,
            observer: function (newVal, oldVal) {}
        },
        navBack: {
            type: Number,
            value: 0,
            observer: function (newVal, oldVal) {}
        },
        sandata: {
            type: Boolean,
            value: false,
            observer: function (newVal, oldVal) {}
        }

    },

    data: {
        navBarHeight: app.globalData.navBarHeight,
        reHeight: app.globalData.reHeight
    },
    attached: function () {},
    methods: {
        reBack() {
                const pages = getCurrentPages()
                var back
                if (!this.data.navBack) {
                    for (let i = 0; i < pages.length; i++) {
                        if (pages[i].route == "pages/rBuild/rBuild") {
                            back = pages.length - i - 1
                            break
                        }
                    }
                } else {
                    back = this.data.navBack
                }
                wx.navigateBack({
                    delta: back,
                })
        }
    }
})