/**
 * BakeUrCurls — Instagram Token Model
 * Stores long-lived Meta Instagram API token & refresh metadata in MongoDB
 * so auto-refreshed tokens survive server restarts.
 */

const mongoose = require('mongoose');

const instagramTokenSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    accessToken: {
      type: String,
      required: true,
    },
    envTokenHash: {
      type: String,
      default: '',
    },
    tokenType: {
      type: String,
      default: 'bearer',
    },
    expiresAt: {
      type: Date,
    },
    refreshedAt: {
      type: Date,
      default: Date.now,
    },
    username: {
      type: String,
      default: 'bakeurcurls',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('InstagramToken', instagramTokenSchema);
