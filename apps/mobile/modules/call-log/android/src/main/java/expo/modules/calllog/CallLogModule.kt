package expo.modules.calllog

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.provider.CallLog
import android.telecom.TelecomManager
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager
import androidx.core.content.ContextCompat
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class CallLogQuery : Record {
  @Field var sinceTimestampMs: Double = 0.0
  @Field var limit: Int = MAX_LIMIT
  @Field var phoneAccountId: String? = null
}

private class PermissionMissingException(permission: String) :
  CodedException("E_PERMISSION", "$permission permission is not granted", null)

private class InvalidQueryException :
  CodedException("E_INVALID_QUERY", "sinceTimestampMs must be >= 0 and limit >= 1", null)

private class QueryFailedException(what: String, cause: Throwable) :
  CodedException("E_QUERY", "Could not read $what", cause)

private const val MAX_LIMIT = 500

private val PROJECTION = arrayOf(
  CallLog.Calls._ID,
  CallLog.Calls.NUMBER,
  CallLog.Calls.CACHED_NAME,
  CallLog.Calls.TYPE,
  CallLog.Calls.DATE,
  CallLog.Calls.DURATION,
  CallLog.Calls.PHONE_ACCOUNT_ID,
)

/**
 * Read-only access to the device call log and active SIM cards.
 *
 * Privacy: phone numbers and contact names are personal data. Never log them;
 * errors carry only codes and generic messages.
 */
class CallLogModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("CallLog")

    AsyncFunction("getSimCards") {
      requirePermission(Manifest.permission.READ_PHONE_STATE)
      try {
        val accountIds = phoneAccountIdsBySubscription()
        context.getSystemService(SubscriptionManager::class.java)
          ?.activeSubscriptionInfoList
          .orEmpty()
          .map { info ->
            mapOf(
              "subscriptionId" to info.subscriptionId,
              "slotIndex" to info.simSlotIndex,
              "displayName" to info.displayName?.toString().orEmpty(),
              "carrierName" to info.carrierName?.toString().orEmpty(),
              "phoneAccountId" to accountIds[info.subscriptionId],
            )
          }
      } catch (error: SecurityException) {
        throw PermissionMissingException(Manifest.permission.READ_PHONE_STATE)
      } catch (error: RuntimeException) {
        throw QueryFailedException("SIM information", error)
      }
    }

    AsyncFunction("getCallLogs") { query: CallLogQuery ->
      requirePermission(Manifest.permission.READ_CALL_LOG)
      if (query.sinceTimestampMs < 0 || query.limit < 1) {
        throw InvalidQueryException()
      }
      readCallLog(query)
    }
  }

  private fun readCallLog(query: CallLogQuery): List<Map<String, Any?>> {
    val limit = query.limit.coerceAtMost(MAX_LIMIT)

    // Parameterised selection: values are bound, never concatenated.
    val selection = StringBuilder("${CallLog.Calls.DATE} > ?")
    val selectionArgs = mutableListOf(query.sinceTimestampMs.toLong().toString())
    query.phoneAccountId?.let { accountId ->
      selection.append(" AND ${CallLog.Calls.PHONE_ACCOUNT_ID} = ?")
      selectionArgs.add(accountId)
    }

    try {
      val rows = mutableListOf<Map<String, Any?>>()
      context.contentResolver.query(
        CallLog.Calls.CONTENT_URI,
        PROJECTION,
        selection.toString(),
        selectionArgs.toTypedArray(),
        "${CallLog.Calls.DATE} ASC",
      )?.use { cursor ->
        val id = cursor.getColumnIndexOrThrow(CallLog.Calls._ID)
        val number = cursor.getColumnIndexOrThrow(CallLog.Calls.NUMBER)
        val name = cursor.getColumnIndexOrThrow(CallLog.Calls.CACHED_NAME)
        val type = cursor.getColumnIndexOrThrow(CallLog.Calls.TYPE)
        val date = cursor.getColumnIndexOrThrow(CallLog.Calls.DATE)
        val duration = cursor.getColumnIndexOrThrow(CallLog.Calls.DURATION)
        val account = cursor.getColumnIndexOrThrow(CallLog.Calls.PHONE_ACCOUNT_ID)

        while (cursor.moveToNext() && rows.size < limit) {
          rows.add(
            mapOf(
              "id" to cursor.getLong(id).toString(),
              "number" to cursor.getString(number).orEmpty(),
              "cachedName" to cursor.getString(name),
              "type" to cursor.getInt(type),
              "timestampMs" to cursor.getLong(date).toDouble(),
              "durationSec" to cursor.getLong(duration).toDouble(),
              "phoneAccountId" to cursor.getString(account),
            ),
          )
        }
      }
      return rows
    } catch (error: SecurityException) {
      throw PermissionMissingException(Manifest.permission.READ_CALL_LOG)
    } catch (error: RuntimeException) {
      throw QueryFailedException("the call log", error)
    }
  }

  /**
   * Maps subscription id -> call-log PHONE_ACCOUNT_ID. Only reliable on
   * Android 11+ (API 30); older devices return an empty map and the JS layer
   * falls back to matching the subscription id string.
   */
  private fun phoneAccountIdsBySubscription(): Map<Int, String> {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return emptyMap()
    val telecom = context.getSystemService(TelecomManager::class.java)
    val telephony = context.getSystemService(TelephonyManager::class.java)
    if (telecom == null || telephony == null) return emptyMap()
    return telecom.callCapablePhoneAccounts
      .mapNotNull { handle ->
        val subscriptionId = telephony.getSubscriptionId(handle)
        if (subscriptionId == SubscriptionManager.INVALID_SUBSCRIPTION_ID) {
          null
        } else {
          subscriptionId to handle.id
        }
      }
      .toMap()
  }

  private fun requirePermission(permission: String) {
    val granted = ContextCompat.checkSelfPermission(context, permission) ==
      PackageManager.PERMISSION_GRANTED
    if (!granted) throw PermissionMissingException(permission)
  }
}
