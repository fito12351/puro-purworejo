import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import {
  buildLeafletMapHtml,
  buildLeafletMapUpdateScript,
  type LeafletMapHtmlOptions,
} from '@puro/shared';
import { merchantTheme as t } from '../theme';

interface Props extends LeafletMapHtmlOptions {
  height: number;
  onPinMove?: (lat: number, lng: number) => void;
}

export function MerchantPinMap({
  height,
  onPinMove,
  center,
  zoom,
  markers,
  showWave1Zones,
  interactivePin,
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
      showWave1Zones,
      interactivePin,
      fitToBounds: false,
      showZoomControl,
    });
  }

  useEffect(() => {
    if (!loadedRef.current) return;
    const js = buildLeafletMapUpdateScript({
      center,
      markers,
      fitToBounds: false,
    });
    webViewRef.current?.injectJavaScript(js);
  }, [center, markers]);

  const handleMessage = (event: WebViewMessageEvent) => {
    if (!onPinMove) return;
    try {
      const msg = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        lat?: number;
        lng?: number;
      };
      if (msg.type === 'PIN_MOVE' && typeof msg.lat === 'number' && typeof msg.lng === 'number') {
        onPinMove(msg.lat, msg.lng);
      }
    } catch {
      // Ignore malformed messages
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
            <ActivityIndicator size="small" color={t.colors.purple} />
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
    backgroundColor: '#F3ECFC',
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: '#F3ECFC',
  },
  loading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F3ECFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
