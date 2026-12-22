-- Relay Full-Text Search (SQLite FTS5) covering message bodies + attachment filenames/OCR/transcripts

-- Virtual inverted-index table: UNINDEXED keeps ID columns filterable without tokenizing UUIDs
CREATE VIRTUAL TABLE IF NOT EXISTS search_index USING fts5(
  message_id UNINDEXED,
  conversation_id UNINDEXED,
  body,            -- Column 2: message chat text (weighted 1.0x in bm25)
  filename,        -- Column 3: attachment filenames (weighted 1.35x in bm25)
  attachment_text, -- Column 4: image caption/OCR + audio transcripts (weighted 1.5x in bm25)
  -- Porter stemmer matches word stems (e.g. "hibernating" <-> "hibernation"); unicode61 handles case-folding
  tokenize = 'porter unicode61'
);

-- Trigger 1: Automatically mirror every new message into search_index on INSERT
CREATE TRIGGER IF NOT EXISTS trg_messages_fts_ai AFTER INSERT ON messages BEGIN
  INSERT INTO search_index (message_id, conversation_id, body, filename, attachment_text)
  VALUES (new.id, new.conversation_id, new.body, '', '');
END;

-- Trigger 2: Keep search_index clean by deleting the entry whenever a message is removed
CREATE TRIGGER IF NOT EXISTS trg_messages_fts_ad AFTER DELETE ON messages BEGIN
  DELETE FROM search_index WHERE message_id = old.id;
END;

-- Trigger 3: Append attachment filename, caption, OCR, and transcript text whenever an attachment is saved
CREATE TRIGGER IF NOT EXISTS trg_attachments_fts_ai AFTER INSERT ON attachments BEGIN
  UPDATE search_index
  SET
    filename = trim(filename || ' ' || new.filename),
    -- COALESCE turns NULL optional fields into empty strings so concatenation never yields NULL
    attachment_text = trim(
      attachment_text || ' ' ||
      COALESCE(new.caption, '') || ' ' ||
      COALESCE(new.ocr_text, '') || ' ' ||
      COALESCE(new.transcript, '')
    )
  WHERE message_id = new.message_id;
END;
