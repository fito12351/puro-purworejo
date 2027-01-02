import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import {
  buildLeafletMapHtml,
  buildLeafletMapUpdateScript,
  type LeafletMapHtmlOptions,
} from '@puro/shared';
import { driverTheme as t } from '../theme';

interface Props extends LeafletMapHtmlOptions {
  height: number;
}

export function DriverLeafletMap({
  height,
  center,
  zoom,
  markers,
  routeCoords,
  routeColor,
  routeDashed,
  showWave1Zones,
  fitToBounds,
  showZoomControl,
}: Props) {
  const webViewRef = useRef<WebView | null>(null);
  const loadedRef = useRef(false);

  const initialHtmlRef = useRef<string | null>(null);
  if (!initialHtmlRef.current) {
    initialHtmlRef.current = buildLeafletMapHtml({
      center,
      zoom,
      markers,
      routeCoords,
      routeColor,
      routeDashed,
      showWave1Zones,
      interactivePin: false,
      fitToBounds,
      showZoomControl,
    });
  }

  useEffect(() => {
    if (!loadedRef.current) return;
    const js = buildLeafletMapUpdateScript({
      center,
      markers,
      routeCoords,
      routeColor,
      routeDashed,
      fitToBounds,
    });
    webViewRef.current?.injectJavaScript(js);
  }, [center, markers, routeCoords, routeColor, routeDashed, fitToBounds]);

  return (
    <View style={[styles.wrap, { height }]}>
      <WebView
        ref={webViewRef}
        source={{ html: initialHtmlRef.current }}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        nestedScrollEnabled
        onLoadEnd={() => {
          loadedRef.current = true;
        }}
        onShouldStartLoadWithRequest={(req) =>
          req.url === 'about:blank' || req.url.startsWith('data:')
        }
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator size="small" color={t.colors.emeraldDark} />
          </View>
        )}
        style={styles.webview}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    backgroundColor: '#EAF7F0',
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: '#EAF7F0',
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#EAF7F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
