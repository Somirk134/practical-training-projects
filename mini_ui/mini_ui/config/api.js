// 后端接口统一管理
// 所有 URL 全部走这里，切换环境改 config/env.js 即可
const env = require('./env.js')

const baseUrl = env.baseUrl
const appId = env.appId

const api = {
    // 暴露基础地址，方便特殊场景拼接
    baseUrl: baseUrl,
    appId: appId,

    // ===== 微信用户 =====
    wxLogin: function (code) {
        return baseUrl + '/wx/user/' + appId + '/login?code=' + code
    },
    wxPhone: baseUrl + '/wx/user/' + appId + '/phone',

    // ===== 用户 =====
    userProfile: baseUrl + '/system/user/profile',

    // ===== 景点 =====
    scenicspotDetail: function (id) {
        return baseUrl + '/travel/scenicspot/' + id
    },
    scenicspotList: baseUrl + '/travel/scenicspot/list',
    scenicspotListPaged: function (num, size) {
        return baseUrl + '/travel/scenicspot/list?pageNum=' + num + '&pageSize=' + size
    },
    scenicNear: function (longitude, latitude, num, size) {
        return baseUrl + '/travel/near?longitude=' + longitude + '&latitude=' + latitude + '&pageNum=' + num + '&pageSize=' + size
    },
    scenicSearch: function (name) {
        return baseUrl + '/travel/list?name=' + name
    },
    scenicByClassification: function (typeId, num, size) {
        return baseUrl + '/classification/selectScenicByClassificatin?classficationId=' + typeId + '&pageNum=' + num + '&pageSize=' + size
    },
    subClassification: baseUrl + '/travel/backstage/selectTravelSubClassification',

    coverPicture: function (type) {
        return baseUrl + '/travel/backstage/getCoverPicture/' + type
    },

    // ===== 活动 =====
    activityList: baseUrl + '/travel/getActivityList',
    activList: baseUrl + '/activ/list',

    // ===== 视频 =====
    videoList: baseUrl + '/travelVideo/list',
    videoDetail: function (id) {
        return baseUrl + '/travelVideo/detail?id=' + id
    },

    // ===== 人物 =====
    humanList: function (id) {
        return baseUrl + '/travel/human/list?id=' + id
    },

    // ===== 轮播 =====
    slideshow: baseUrl + '/travel/slideshow/random',

    // ===== 浏览量 =====
    insertViews: baseUrl + '/views/insertViews',
    insertScenicViews: function (id) {
        return baseUrl + '/views/insertScenicViews?scenicId=' + id
    },
    insertVrViews: function (id) {
        return baseUrl + '/views/insertVrViews?scenicId=' + id
    },

    // ===== 拍照识别 =====
    scanThing: baseUrl + '/travel/scanthing',

    // ===== H5 页面 =====
    h5OrderCenter: function (token) {
        return baseUrl + '/xhhy_ly/h5/orderCenter/?wxtoken=' + token
    },
    h5Appointment: function (id, token) {
        return baseUrl + '/xhhy_ly/h5/appointment/' + id + '?wxtoken=' + token
    }
}

module.exports = api
