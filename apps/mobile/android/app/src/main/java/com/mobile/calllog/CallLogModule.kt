package com.mobile.calllog

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.provider.CallLog
import android.telecom.TelecomManager
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager
import androidx.core.content.ContextCompat
import com.facebook.fbreact.specs.NativeCallLogSpec
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.bridge.WritableMap

/**
 * Read-only access to the device call log and active SIM cards.
 *
 * Privacy: phone numbers and contact names are personal data. Never log them
 * here; errors carry only codes and generic messages.
 */
class CallLogModule(reactContext: ReactApplicationContext) :
  NativeCallLogSpec(reactContext) {

  override fun getSimCards(promise: Promise) {
    if (!hasPermission(Manifest.permission.READ_PHONE_STATE)) {
      promise.reject(E_PERMISSION, "READ_PHONE_STATE permission is not granted")
      return
    }
    try {
      val subscriptionManager =
        reactApplicationContext.getSystemService(SubscriptionManager::class.java)
      val accountIds = phoneAccountIdsBySubscription()
      val result = Arguments.createArray()
      subscriptionManager?.activeSubscriptionInfoList.orEmpty().forEach { info ->
        val sim = Arguments.createMap()
        sim.putInt("subscriptionId", info.subscriptionId)
        sim.putInt("slotIndex", info.simSlotIndex)
        sim.putString("displayName", info.displayName?.toString().orEmpty())
        sim.putString("carrierName", info.carrierName?.toString().orEmpty())
        putNullableString(sim, "phoneAccountId", accountIds[info.subscriptionId])
        result.pushMap(sim)
      }
      promise.resolve(result)
    } catch (error: SecurityException) {
      promise.reject(E_PERMISSION, "SIM information is not accessible")
    } catch (error: RuntimeException) {
      promise.reject(E_QUERY, "Could not read SIM information")
    }
  }

  override fun getCallLogs(query: ReadableMap, promise: Promise) {
    if (!hasPermission(Manifest.permission.READ_CALL_LOG)) {
      promise.reject(E_PERMISSION, "READ_CALL_LOG permission is not granted")
      return
    }
    val since = if (query.hasKey("sinceTimestampMs")) query.getDouble("sinceTimestampMs") else 0.0
    val requestedLimit = if (query.hasKey("limit")) query.getDouble("limit").toInt() else MAX_LIMIT
    val phoneAccountId =
      if (query.hasKey("phoneAccountId") && !query.isNull("phoneAccountId")) {
        query.getString("phoneAccountId")
      } else {
        null
      }
    if (since < 0 || requestedLimit < 1) {
      promise.reject(E_INVALID_QUERY, "sinceTimestampMs must be >= 0 and limit >= 1")
      return
    }
    val limit = requestedLimit.coerceAtMost(MAX_LIMIT)

    // Parameterised selection: values are bound, never concatenated.
    val selection = StringBuilder("${CallLog.Calls.DATE} > ?")
    val selectionArgs = mutableListOf(since.toLong().toString())
    if (phoneAccountId != null) {
      selection.append(" AND ${CallLog.Calls.PHONE_ACCOUNT_ID} = ?")
      selectionArgs.add(phoneAccountId)
    }

    try {
      val result = Arguments.createArray()
      reactApplicationContext.contentResolver.query(
        CallLog.Calls.CONTENT_URI,
        PROJECTION,
        selection.toString(),
        selectionArgs.toTypedArray(),
        "${CallLog.Calls.DATE} ASC",
      )?.use { cursor ->
        val idIndex = cursor.getColumnIndexOrThrow(CallLog.Calls._ID)
        val numberIndex = cursor.getColumnIndexOrThrow(CallLog.Calls.NUMBER)
        val nameIndex = cursor.getColumnIndexOrThrow(CallLog.Calls.CACHED_NAME)
        val typeIndex = cursor.getColumnIndexOrThrow(CallLog.Calls.TYPE)
        val dateIndex = cursor.getColumnIndexOrThrow(CallLog.Calls.DATE)
        val durationIndex = cursor.getColumnIndexOrThrow(CallLog.Calls.DURATION)
        val accountIndex = cursor.getColumnIndexOrThrow(CallLog.Calls.PHONE_ACCOUNT_ID)

        while (cursor.moveToNext() && result.size() < limit) {
          val entry = Arguments.createMap()
          entry.putString("id", cursor.getLong(idIndex).toString())
          entry.putString("number", cursor.getString(numberIndex).orEmpty())
          putNullableString(entry, "cachedName", cursor.getString(nameIndex))
          entry.putInt("type", cursor.getInt(typeIndex))
          entry.putDouble("timestampMs", cursor.getLong(dateIndex).toDouble())
          entry.putDouble("durationSec", cursor.getLong(durationIndex).toDouble())
          putNullableString(entry, "phoneAccountId", cursor.getString(accountIndex))
          result.pushMap(entry)
        }
      }
      promise.resolve(result)
    } catch (error: SecurityException) {
      promise.reject(E_PERMISSION, "Call log is not accessible")
    } catch (error: RuntimeException) {
      promise.reject(E_QUERY, "Could not read the call log")
    }
  }

  /**
   * Maps subscription id -> call-log PHONE_ACCOUNT_ID. Only reliable on
   * Android 11+ (API 30); older devices return an empty map and the JS layer
   * falls back to matching the subscription id string.
   */
  private fun phoneAccountIdsBySubscription(): Map<Int, String> {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return emptyMap()
    val telecom = reactApplicationContext.getSystemService(TelecomManager::class.java)
    val telephony = reactApplicationContext.getSystemService(TelephonyManager::class.java)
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

  private fun hasPermission(permission: String): Boolean =
    ContextCompat.checkSelfPermission(reactApplicationContext, permission) ==
      PackageManager.PERMISSION_GRANTED

  private fun putNullableString(map: WritableMap, key: String, value: String?) {
    if (value == null) map.putNull(key) else map.putString(key, value)
  }

  companion object {
    const val NAME = NativeCallLogSpec.NAME
    private const val MAX_LIMIT = 500
    private const val E_PERMISSION = "E_PERMISSION"
    private const val E_INVALID_QUERY = "E_INVALID_QUERY"
    private const val E_QUERY = "E_QUERY"

    private val PROJECTION = arrayOf(
      CallLog.Calls._ID,
      CallLog.Calls.NUMBER,
      CallLog.Calls.CACHED_NAME,
      CallLog.Calls.TYPE,
      CallLog.Calls.DATE,
      CallLog.Calls.DURATION,
      CallLog.Calls.PHONE_ACCOUNT_ID,
    )
  }
}
