/**
 * @format
 */

import { AppRegistry } from 'react-native';
import { SDKPortal } from '@htyf-mp/rn-sdk';
import App from './src';
import { name as appName, htyf } from './app.json';

/** 为独立 RN 入口挂载官方 SDK，使用当前应用的 ID 隔离运行时状态。 */
function RootApp() {
  return (
    <>
      <App />
      <SDKPortal
        isNative={false}
        setGloabl={true}
        currentGlobal={globalThis}
        appid={htyf.appid}
        launchOptions={{}}
      />
    </>
  );
}

AppRegistry.registerComponent(appName, () => RootApp);
