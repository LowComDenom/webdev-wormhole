-- Relay Full-Text Search (SQLite FTS5) covering message text + attachment filenames/OCR/transcripts

CREATE VIRTUAL TABLE IF NOT EXISTS search_index USING fts5(
  message_id UNINDEXED,
  conversation_id UNINDEXED,
  body,
  filename,
  attachment_text,
  tokenize = 'porter unicode61'
);

-- Keep FTS5 synchronized when messages are inserted or deleted
CREATE TRIGGER IF NOT EXISTS trg_messages_fts_ai AFTER INSERT ON messages BEGIN
  INSERT INTO search_index (message_id, conversation_id, body, filename, attachment_text)
  VALUES (new.id, new.conversation_id, new.body, '', '');
END;

CREATE TRIGGER IF NOT EXISTS trg_messages_fts_ad AFTER DELETE ON messages BEGIN
  DELETE FROM search_index WHERE message_id = old.id;
END;

-- Mirror attachment searchable metadata into search_index whenever an attachment row is saved
CREATE TRIGGER IF NOT EXISTS trg_attachments_fts_ai AFTER INSERT ON attachments BEGIN
  UPDATE search_index
  SET
    filename = trim(filename || ' ' || new.filename),
    attachment_text = trim(
      attachment_text || ' ' ||
      COALESCE(new.caption, '') || ' ' ||
      COALESCE(new.ocr_text, '') || ' ' ||
      COALESCE(new.transcript, '')
    )
  WHERE message_id = new.message_id;
END;
