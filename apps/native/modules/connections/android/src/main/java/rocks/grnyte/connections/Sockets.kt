package rocks.grnyte.connections

import java.net.InetAddress
import java.net.Socket
import java.util.Collections
import java.util.WeakHashMap
import javax.net.SocketFactory

/** OkHttp keeps a connection from before a network change and puts new requests on it, where they wait. */
internal object Sockets : SocketFactory() {
  private val open: MutableSet<Socket> = Collections.newSetFromMap(WeakHashMap())

  /** The one OkHttp calls; it connects the socket itself. */
  override fun createSocket(): Socket = Socket().also { synchronized(open) { open.add(it) } }

  /** All but loopback ones, which no network change breaks: Metro's in a development build. */
  fun close() {
    val closing = synchronized(open) {
      open.filter { it.inetAddress?.isLoopbackAddress != true }.also { open.removeAll(it.toSet()) }
    }
    closing.forEach { runCatching { it.close() } }
  }

  override fun createSocket(host: String, port: Int): Socket = throw UnsupportedOperationException()
  override fun createSocket(host: String, port: Int, localHost: InetAddress, localPort: Int): Socket =
    throw UnsupportedOperationException()
  override fun createSocket(host: InetAddress, port: Int): Socket = throw UnsupportedOperationException()
  override fun createSocket(address: InetAddress, port: Int, localAddress: InetAddress, localPort: Int): Socket =
    throw UnsupportedOperationException()
}
