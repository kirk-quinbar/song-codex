package app.songcodex.android.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.Send
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.RestartAlt
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import app.songcodex.android.data.FirestoreRepository
import app.songcodex.android.model.ContactCategory
import app.songcodex.android.model.ContactMessageInput
import app.songcodex.android.model.ValidationLimits
import app.songcodex.android.ui.components.FeedbackBanner
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ContactScreen(
    userId: String,
    defaultName: String,
    defaultEmail: String,
    firestoreRepository: FirestoreRepository,
) {
    val scope = rememberCoroutineScope()

    var name by remember(defaultName) { mutableStateOf(defaultName) }
    var email by remember(defaultEmail) { mutableStateOf(defaultEmail) }
    var category by remember { mutableStateOf(ContactCategory.GENERAL) }
    var topicExpanded by remember { mutableStateOf(false) }
    var subject by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }

    var submitting by remember { mutableStateOf(false) }
    var sent by remember { mutableStateOf(false) }
    var feedback by remember { mutableStateOf<Pair<Boolean, String>?>(null) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
    ) {
        Surface(
            shape = RoundedCornerShape(24.dp),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
            color = MaterialTheme.colorScheme.surfaceContainerLow,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = MaterialTheme.colorScheme.primaryContainer,
                        modifier = Modifier.size(40.dp),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                Icons.Outlined.Email,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                    }
                    Column {
                        Text("Send a Message", style = MaterialTheme.typography.titleMedium)
                        Text(
                            "Submissions are saved directly to Cloud Firestore.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }

                OutlinedTextField(
                    value = name,
                    onValueChange = { if (it.length <= ValidationLimits.MAX_CONTACT_NAME_CHARS) name = it },
                    label = { Text("Your Name") },
                    placeholder = { Text("Alex Morgan") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )

                OutlinedTextField(
                    value = email,
                    onValueChange = { if (it.length <= ValidationLimits.MAX_CONTACT_EMAIL_CHARS) email = it },
                    label = { Text("Email Address *") },
                    placeholder = { Text("you@example.com") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )

                ExposedDropdownMenuBox(
                    expanded = topicExpanded,
                    onExpandedChange = { topicExpanded = it },
                ) {
                    OutlinedTextField(
                        value = category.label,
                        onValueChange = {},
                        readOnly = true,
                        label = { Text("Topic") },
                        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = topicExpanded) },
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                            .fillMaxWidth(),
                    )
                    ExposedDropdownMenu(
                        expanded = topicExpanded,
                        onDismissRequest = { topicExpanded = false },
                    ) {
                        ContactCategory.entries.forEach { opt ->
                            DropdownMenuItem(
                                text = { Text(opt.label) },
                                onClick = {
                                    category = opt
                                    topicExpanded = false
                                },
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = subject,
                    onValueChange = { if (it.length <= ValidationLimits.MAX_CONTACT_SUBJECT_CHARS) subject = it },
                    label = { Text("Subject *") },
                    placeholder = { Text("How can we help?") },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )

                OutlinedTextField(
                    value = message,
                    onValueChange = { if (it.length <= ValidationLimits.MAX_CONTACT_MESSAGE_CHARS) message = it },
                    label = { Text("Message *") },
                    placeholder = { Text("Share details about your question, idea, or issue...") },
                    supportingText = {
                        Text("${message.length} / ${ValidationLimits.MAX_CONTACT_MESSAGE_CHARS} chars")
                    },
                    minLines = 5,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )

                feedback?.let { (isError, msg) ->
                    FeedbackBanner(message = msg, isError = isError)
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.End),
                ) {
                    if (sent) {
                        OutlinedButton(
                            onClick = {
                                name = ""
                                email = ""
                                category = ContactCategory.GENERAL
                                subject = ""
                                message = ""
                                feedback = null
                                sent = false
                            }
                        ) {
                            Icon(Icons.Outlined.RestartAlt, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Reset")
                        }
                    }

                    Button(
                        enabled = !submitting && email.isNotBlank() && subject.isNotBlank() && message.isNotBlank(),
                        onClick = {
                            scope.launch {
                                submitting = true
                                feedback = null
                                try {
                                    firestoreRepository.submitContactMessage(
                                        userId = userId,
                                        input = ContactMessageInput(
                                            name = name,
                                            email = email,
                                            category = category,
                                            subject = subject,
                                            message = message,
                                        ),
                                    )
                                    sent = true
                                    feedback = false to "Message received! Thank you for reaching out to the SongCodex team."
                                } catch (err: Throwable) {
                                    feedback = true to (err.message ?: "Failed to send message.")
                                } finally {
                                    submitting = false
                                }
                            }
                        },
                    ) {
                        Icon(Icons.AutoMirrored.Outlined.Send, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(if (submitting) "Sending..." else "Send Message")
                    }
                }
            }
        }
    }
}
