// 环境配置：切换环境只需修改下面的 CURRENT_ENV
// appId使用自己小程序的appid 去微信小程序开发官网申请
// dev  - 本地开发
// test - 测试环境
// prod - 生产环境
const CURRENT_ENV = 'dev'

const ENV_MAP = {
  dev: {
    baseUrl: 'http://127.0.0.1:8020',
    vrBaseUrl:'https://ar-travel-file.1jiaohu.com/vtour/tour.html',
    appId: '请输入你的appid'
  },
  test: {
    baseUrl: '',
    vrBaseUrl:'',
    appId: ''
  },
  prod: {
    baseUrl: '',
    vrBaseUrl:'',
    appId: ''
  }
}

module.exports = ENV_MAP[CURRENT_ENV]
