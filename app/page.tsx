'use client'

import { useState, useEffect } from 'react'
import { callAIAgent, type NormalizedAgentResponse } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2, Check, X, RefreshCw, Mail, Send } from 'lucide-react'

// Agent Configuration
const AGENT_ID = '6985e0b53129182f6dfb4ab2'

// TypeScript interfaces based on test response data
interface EmailSummaryResult {
  emails_fetched: number
  summary_text: string
  slack_channel: string
  posted_successfully: boolean
}

interface EmailSummaryResponse extends NormalizedAgentResponse {
  result: EmailSummaryResult
}

interface HistoryEntry {
  id: string
  timestamp: string
  emails_fetched: number
  summary_text: string
  slack_channel: string
  posted_successfully: boolean
  status: 'success' | 'error'
}

export default function Home() {
  const [loading, setLoading] = useState(false)
  const [currentSummary, setCurrentSummary] = useState<EmailSummaryResult | null>(null)
  const [currentStatus, setCurrentStatus] = useState<'success' | 'error' | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [gmailConnected, setGmailConnected] = useState(true)
  const [slackConnected, setSlackConnected] = useState(true)

  // Load history from localStorage
  useEffect(() => {
    const savedHistory = localStorage.getItem('email_summary_history')
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory))
      } catch (error) {
        console.error('Failed to parse history:', error)
      }
    }
  }, [])

  // Save history to localStorage
  const saveToHistory = (result: EmailSummaryResult, status: 'success' | 'error') => {
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random()}`,
      timestamp: new Date().toISOString(),
      emails_fetched: result.emails_fetched,
      summary_text: result.summary_text,
      slack_channel: result.slack_channel,
      posted_successfully: result.posted_successfully,
      status,
    }

    const updatedHistory = [entry, ...history].slice(0, 10) // Keep last 10 entries
    setHistory(updatedHistory)
    localStorage.setItem('email_summary_history', JSON.stringify(updatedHistory))
  }

  const handleSummarize = async () => {
    setLoading(true)
    setCurrentSummary(null)
    setCurrentStatus(null)

    try {
      const result = await callAIAgent(
        'Please fetch my latest emails from Gmail, summarize them with sender, subject, key points, and action items, then post the summary to the designated Slack channel',
        AGENT_ID
      )

      if (result.success) {
        const response = result.response as EmailSummaryResponse
        setCurrentSummary(response.result)
        setCurrentStatus(response.status)
        saveToHistory(response.result, response.status)

        // Check connection status from error messages
        if (response.status === 'error' && response.result.summary_text.includes('No connected Gmail')) {
          setGmailConnected(false)
        }
      } else {
        // Handle network or API errors
        setCurrentStatus('error')
        const errorResult: EmailSummaryResult = {
          emails_fetched: 0,
          summary_text: result.error || 'Failed to connect to the agent',
          slack_channel: '',
          posted_successfully: false,
        }
        setCurrentSummary(errorResult)
        saveToHistory(errorResult, 'error')
      }
    } catch (error) {
      setCurrentStatus('error')
      const errorResult: EmailSummaryResult = {
        emails_fetched: 0,
        summary_text: error instanceof Error ? error.message : 'An unexpected error occurred',
        slack_channel: '',
        posted_successfully: false,
      }
      setCurrentSummary(errorResult)
      saveToHistory(errorResult, 'error')
    } finally {
      setLoading(false)
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-3 rounded-lg shadow-md">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Email Summary to Slack</h1>
                <p className="text-sm text-gray-500">Automated email digests delivered to your team</p>
              </div>
            </div>

            {/* Connection Status */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {gmailConnected ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <X className="w-4 h-4 text-red-500" />
                )}
                <span className="text-sm text-gray-600">Gmail</span>
              </div>
              <div className="flex items-center gap-2">
                {slackConnected ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <X className="w-4 h-4 text-red-500" />
                )}
                <span className="text-sm text-gray-600">Slack</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {/* Action Card */}
        <Card className="shadow-lg border-blue-100">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-white border-b border-blue-100">
            <CardTitle className="text-lg font-semibold text-gray-900">
              Generate Email Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <p className="text-gray-600">
                Click the button below to fetch your latest emails, generate an AI summary, and post it to Slack
              </p>
              <Button
                onClick={handleSummarize}
                disabled={loading}
                size="lg"
                className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold px-8 py-6 text-base shadow-lg hover:shadow-xl transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5 mr-2" />
                    Summarize & Send to Slack
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Summary Preview Card */}
        {currentSummary && (
          <Card className={`shadow-lg ${currentStatus === 'success' ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
            <CardHeader className={`border-b ${currentStatus === 'success' ? 'border-green-200 bg-green-100' : 'border-red-200 bg-red-100'}`}>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Latest Summary
                </CardTitle>
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
                  currentStatus === 'success'
                    ? 'bg-green-200 text-green-800'
                    : 'bg-red-200 text-red-800'
                }`}>
                  {currentStatus === 'success' ? (
                    <>
                      <Check className="w-4 h-4" />
                      Success
                    </>
                  ) : (
                    <>
                      <X className="w-4 h-4" />
                      Error
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              {/* Metadata */}
              <div className="flex items-center gap-6 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span className="font-medium">{currentSummary.emails_fetched} emails</span>
                </div>
                {currentSummary.slack_channel && (
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4" />
                    <span>Posted to #{currentSummary.slack_channel}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  {currentSummary.posted_successfully ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <X className="w-4 h-4 text-red-600" />
                  )}
                  <span>{currentSummary.posted_successfully ? 'Delivered' : 'Not delivered'}</span>
                </div>
              </div>

              {/* Summary Content */}
              <div className="bg-white p-4 rounded-lg border border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-2">Summary</h3>
                <p className="text-gray-700 whitespace-pre-wrap">{currentSummary.summary_text}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* History Section */}
        {history.length > 0 && (
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-gray-50 to-white border-b border-gray-200">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Recent History
                </CardTitle>
                <RefreshCw className="w-4 h-4 text-gray-400" />
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {history.map((entry) => (
                  <div
                    key={entry.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">
                          {formatTimestamp(entry.timestamp)}
                        </span>
                        <div className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          entry.status === 'success'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {entry.status === 'success' ? (
                            <div className="flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              Success
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <X className="w-3 h-3" />
                              Error
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span>{entry.emails_fetched} emails</span>
                        {entry.slack_channel && <span>#{entry.slack_channel}</span>}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">{entry.summary_text}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
