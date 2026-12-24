const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('__CADENCE_NATIVE__', true);
