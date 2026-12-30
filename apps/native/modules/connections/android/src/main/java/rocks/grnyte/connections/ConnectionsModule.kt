package rocks.grnyte.connections

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ConnectionsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Connections")

    Function("close") { Sockets.close() }
  }
}
