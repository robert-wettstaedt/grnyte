package rocks.grnyte.connections

import android.app.Application
import android.content.Context
import com.facebook.react.modules.network.OkHttpClientFactory
import com.facebook.react.modules.network.OkHttpClientProvider
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package

class ConnectionsPackage : Package {
  override fun createApplicationLifecycleListeners(context: Context): List<ApplicationLifecycleListener> =
    listOf(object : ApplicationLifecycleListener {
      // The builder without a disk cache: the factory also serves `expo-image`, whose photos would outlive a sign-out in it.
      override fun onCreate(application: Application) =
        OkHttpClientProvider.setOkHttpClientFactory(
          OkHttpClientFactory { OkHttpClientProvider.createClientBuilder().socketFactory(Sockets).build() }
        )
    })
}
