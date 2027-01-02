import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import {
  buildLeafletMapHtml,
  buildLeafletMapUpdateScript,
  type LeafletMapHtmlOptions,
} from '@puro/shared';
import { theme } from '../theme';

interface Props extends LeafletMapHtmlOptions {
  height: number;
  onPinMove?: (lat: number, lng: number, markerId?: string | null) => void;
}

export function LeafletMapView({
  height,
  onPinMove,
  center,
  zoom,
  markers,
  routeCoords,
  routeColor,
  routeDashed,
  showWave1Zones,
  interactivePin,
  fitToBounds,
  showZoomControl,
}: Props) {
  const webViewRef = useRef<WebView | null>(null);
  const loadedRef = useRef(false);

  // Build initial Leaflet HTML ONCE so pin drags / GPS updates never tear down the WebView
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
      interactivePin,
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

  const handleMessage = (event: WebViewMessageEvent) => {
    if (!onPinMove) return;
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        lat?: number;
        lng?: number;
        markerId?: string | null;
      };
      if (msg.type === 'PIN_MOVE' && typeof msg.lat === 'number' && typeof msg.lng === 'number') {
        onPinMove(msg.lat, msg.lng, msg.markerId);
      }
    } catch {
      // Ignore malformed webview messages
    }
  };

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
        onMessage={handleMessage}
        startInLoadingState
        renderLoading={() => (
          <View style={styles.loading}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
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
