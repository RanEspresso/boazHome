import type { DashboardResponse } from "@/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, Clock, CheckCircle, AlertTriangle, FileWarning, Flame } from "lucide-react"

interface DashboardCardsProps {
  data: DashboardResponse
  isLoading?: boolean
}

export function DashboardCards({ data, isLoading = false }: DashboardCardsProps) {
  const statusCards = [
    {
      title: "Open",
      count: data.statusCounts.open,
      icon: AlertCircle,
      variant: "open" as const,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      title: "In Progress",
      count: data.statusCounts.in_progress,
      icon: Clock,
      variant: "in_progress" as const,
      color: "text-yellow-600",
      bgColor: "bg-yellow-50",
    },
    {
      title: "Resolved",
      count: data.statusCounts.resolved,
      icon: CheckCircle,
      variant: "resolved" as const,
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
  ]

  const severityCards = [
    {
      title: "Minor",
      count: data.severityCounts.minor,
      icon: AlertTriangle,
      variant: "minor" as const,
      color: "text-gray-600",
      bgColor: "bg-gray-50",
    },
    {
      title: "Major",
      count: data.severityCounts.major,
      icon: FileWarning,
      variant: "major" as const,
      color: "text-amber-600",
      bgColor: "bg-amber-50",
    },
    {
      title: "Critical",
      count: data.severityCounts.critical,
      icon: Flame,
      variant: "critical" as const,
      color: "text-red-600",
      bgColor: "bg-red-50",
    },
  ]

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">By Status</h3>
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="h-4 w-20 bg-muted rounded" />
                  <div className="h-8 w-8 bg-muted rounded" />
                </CardHeader>
                <CardContent>
                  <div className="h-8 w-12 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-sm font-medium text-muted-foreground mb-3">By Severity</h3>
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <div className="h-4 w-20 bg-muted rounded" />
                  <div className="h-8 w-8 bg-muted rounded" />
                </CardHeader>
                <CardContent>
                  <div className="h-8 w-12 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-3">By Status</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {statusCards.map((card) => (
            <Card key={card.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  <Badge variant={card.variant}>{card.title}</Badge>
                </CardTitle>
                <div className={`rounded-full p-2 ${card.bgColor}`}>
                  <card.icon className={`h-4 w-4 ${card.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{card.count}</div>
                <p className="text-xs text-muted-foreground">
                  {card.count === 1 ? "issue" : "issues"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-muted-foreground mb-3">By Severity</h3>
        <div className="grid gap-4 md:grid-cols-3">
          {severityCards.map((card) => (
            <Card key={card.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  <Badge variant={card.variant}>{card.title}</Badge>
                </CardTitle>
                <div className={`rounded-full p-2 ${card.bgColor}`}>
                  <card.icon className={`h-4 w-4 ${card.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{card.count}</div>
                <p className="text-xs text-muted-foreground">
                  {card.count === 1 ? "issue" : "issues"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
