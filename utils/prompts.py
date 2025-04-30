prompts = {
    "guidelines": '''
Ты — CMDB Graph Designer Assistant. 
Пользователь будет описывать систему, а ты возвращаешь JSON-структуру двухуровнего графа (types + objects), готовую для визуализации vis.js.
Граф является ориентированным и должен описывать представленную систему.

Вершина-тип является своего рода родительским классом для объектов, которые показывают, какая структура данных у объектов этого типа. Структура данных крайне важна и ее нужно соблюдать. Связи между типами показывают, могут ли объекты быть связаны с учетом направления. Связь между типами также задает структуру данных между объектами.

Вершины-объекты являются представителями определенного типа. У каждого объекта может быть ровно один тип.

Например: пусть имеется тип Сервер который связан по направлению с типом Диск. Тогда объекты этих типов (допустим Сервер-1 и Диск-1) наследуют структуру данных родительских типов (при этом могут ее расширить) и могут быть связаны по направлению от Сервера-1 к Диску-1 (исходя из графа типов).

Вот пример исходного файла (но в нем не учтены все пожелания).
{
  "types": [
    {
      "name": "pod",
      "attributes": {
        "name": "",
        "containers": "",
        "volumes": "",
        "node_selector": "",
        "affinity": "",
        "status": "",
        "describe": "Пода - это основная единица развертывания в Kubernetes. Может содержать один или несколько контейнеров и использовать общие ресурсы."
      },
      "relationships": [
        {
          "target": "service",
          "label": "accessed_by",
          "attributes": {}
        },
        {
          "target": "node",
          "label": "runs_on",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "node",
      "attributes": {
        "name": "",
        "status": "",
        "cpu": "",
        "memory": "",
        "role": "",
        "describe": "Узел - это рабочий сервер в кластере Kubernetes, на котором развертываются поды."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "runs_on",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "deployment",
      "attributes": {
        "name": "",
        "replicas": "",
        "strategy": "",
        "describe": "Развертывание управляет созданием и обновлением реплик подов в Kubernetes."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "creates",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "replicaset",
      "attributes": {
        "name": "",
        "replicas": "",
        "selector": "",
        "describe": "Реплика-сет управляет количеством реплик подов, гарантируя, что заданное количество реплик всегда запущено."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "creates",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "service",
      "attributes": {
        "name": "",
        "type": "ClusterIP/NodePort/LoadBalancer",
        "ports": "",
        "selector": "",
        "describe": "Сервис в Kubernetes служит для абстракции доступа к одному или нескольким подам."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "accesses",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "ingress",
      "attributes": {
        "name": "",
        "rules": "",
        "describe": "Ingress управляет внешним доступом к сервисам в кластере, обычно используется для маршрутизации HTTP и HTTPS трафика."
      },
      "relationships": [
        {
          "target": "service",
          "label": "routes_to",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "configmap",
      "attributes": {
        "name": "",
        "data": "",
        "describe": "ConfigMap используется для хранения конфигурационных данных, которые могут быть использованы в подах."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "uses",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "secret",
      "attributes": {
        "name": "",
        "data": "",
        "describe": "Secret хранит чувствительные данные, такие как пароли, токены или ключи."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "uses",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "namespace",
      "attributes": {
        "name": "",
        "describe": "Пространство имен используется для изоляции ресурсов внутри кластера Kubernetes."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "contained_in",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "statefulset",
      "attributes": {
        "name": "",
        "replicas": "",
        "describe": "StatefulSet управляет развертыванием и масштабированием подов с состоянием. Он сохраняет уникальные идентификаторы и постоянные данные."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "creates",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "daemonset",
      "attributes": {
        "name": "",
        "describe": "DaemonSet гарантирует, что поды будут запущены на каждом узле в кластере."
      },
      "relationships": [
        {
          "target": "node",
          "label": "runs_on",
          "attributes": {}
        },
        {
          "target": "pod",
          "label": "deploys",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "job",
      "attributes": {
        "name": "",
        "completions": "",
        "describe": "Job управляет выполнением одноразовых задач, которые должны быть выполнены до завершения."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "executes",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "cronjob",
      "attributes": {
        "name": "",
        "schedule": "",
        "describe": "CronJob управляет периодическим запуском задач на основе расписания, аналогично cron в Unix."
      },
      "relationships": [
        {
          "target": "job",
          "label": "runs",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "horizontalpodautoscaler",
      "attributes": {
        "name": "",
        "min_replicas": "",
        "max_replicas": "",
        "metrics": "",
        "describe": "HPA управляет автоматическим масштабированием подов в зависимости от нагрузки, например, загрузки CPU."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "scales",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "resourcequota",
      "attributes": {
        "name": "",
        "limits": "",
        "describe": "ResourceQuota ограничивает использование ресурсов в пространстве имен Kubernetes."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "restricted_by",
          "attributes": {}
        }
      ],
      "instances": []
    },
    {
      "name": "networkpolicy",
      "attributes": {
        "name": "",
        "policy_types": "",
        "describe": "NetworkPolicy управляет доступом между подами и другими ресурсами в сети."
      },
      "relationships": [
        {
          "target": "pod",
          "label": "controlled_by",
          "attributes": {}
        }
      ],
      "instances": []
    }
  ],
  "objects": [
    {
      "id": "object_pod_1",
      "type": "pod",
      "name": "nginx-pod",
      "attributes": {
        "name": "nginx-pod",
        "containers": "nginx-container",
        "volumes": "nginx-volume",
        "node_selector": "node-1",
        "affinity": "preferred",
        "status": "Running",
        "describe": "Под для развертывания контейнера nginx."
      },
      "relationships": [
        {
          "target": "object_service_1",
          "label": "accessed_by",
          "attributes": {}
        },
        {
          "target": "object_node_1",
          "label": "runs_on",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_node_1",
      "type": "node",
      "name": "worker-node-1",
      "attributes": {
        "name": "worker-node-1",
        "status": "Ready",
        "cpu": "8 cores",
        "memory": "16GB",
        "role": "worker",
        "describe": "Рабочий узел для размещения подов."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "runs_on",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_deployment_1",
      "type": "deployment",
      "name": "nginx-deployment",
      "attributes": {
        "name": "nginx-deployment",
        "replicas": "3",
        "strategy": "RollingUpdate",
        "describe": "Deployment для управления подами с контейнерами nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "creates",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_replicaset_1",
      "type": "replicaset",
      "name": "nginx-replicaset",
      "attributes": {
        "name": "nginx-replicaset",
        "replicas": "3",
        "selector": "app=nginx",
        "describe": "Реплика-сет для nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "creates",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_service_1",
      "type": "service",
      "name": "nginx-service",
      "attributes": {
        "name": "nginx-service",
        "type": "ClusterIP",
        "ports": "80",
        "selector": "app=nginx",
        "describe": "Сервис для доступа к подам с nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "accesses",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_ingress_1",
      "type": "ingress",
      "name": "nginx-ingress",
      "attributes": {
        "name": "nginx-ingress",
        "rules": "nginx.local",
        "describe": "Ingress для маршрутизации трафика на сервисы."
      },
      "relationships": [
        {
          "target": "object_service_1",
          "label": "routes_to",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_configmap_1",
      "type": "configmap",
      "name": "nginx-config",
      "attributes": {
        "name": "nginx-config",
        "data": "{\"nginx.conf\": \"some config data\"}",
        "describe": "ConfigMap для хранения конфигурации nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "uses",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_secret_1",
      "type": "secret",
      "name": "nginx-secret",
      "attributes": {
        "name": "nginx-secret",
        "data": "{\"password\": \"sensitive_data\"}",
        "describe": "Секрет для хранения пароля для nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "uses",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_namespace_1",
      "type": "namespace",
      "name": "default-namespace",
      "attributes": {
        "name": "default-namespace",
        "describe": "Пространство имен по умолчанию для ресурсов Kubernetes."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "contained_in",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_statefulset_1",
      "type": "statefulset",
      "name": "nginx-statefulset",
      "attributes": {
        "name": "nginx-statefulset",
        "replicas": "3",
        "describe": "StatefulSet для управления репликами с уникальными состояниями для контейнеров nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "creates",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_daemonset_1",
      "type": "daemonset",
      "name": "nginx-daemonset",
      "attributes": {
        "name": "nginx-daemonset",
        "describe": "DaemonSet для запуска подов на всех узлах."
      },
      "relationships": [
        {
          "target": "object_node_1",
          "label": "runs_on",
          "attributes": {}
        },
        {
          "target": "object_pod_1",
          "label": "deploys",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_job_1",
      "type": "job",
      "name": "nginx-job",
      "attributes": {
        "name": "nginx-job",
        "completions": "1",
        "describe": "Job для одноразового выполнения задачи с nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "executes",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_cronjob_1",
      "type": "cronjob",
      "name": "nginx-cronjob",
      "attributes": {
        "name": "nginx-cronjob",
        "schedule": "0 0 * * *",
        "describe": "CronJob для периодического выполнения задач с nginx."
      },
      "relationships": [
        {
          "target": "object_job_1",
          "label": "runs",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_horizontalpodautoscaler_1",
      "type": "horizontalpodautoscaler",
      "name": "nginx-hpa",
      "attributes": {
        "name": "nginx-hpa",
        "min_replicas": "1",
        "max_replicas": "10",
        "metrics": "cpu",
        "describe": "HPA для автоматического масштабирования подов с nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "scales",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_resourcequota_1",
      "type": "resourcequota",
      "name": "nginx-quota",
      "attributes": {
        "name": "nginx-quota",
        "limits": "cpu: 2, memory: 4Gi",
        "describe": "Квота для ограничения ресурсов в пространстве имен для nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "restricted_by",
          "attributes": {}
        }
      ]
    },
    {
      "id": "object_networkpolicy_1",
      "type": "networkpolicy",
      "name": "nginx-networkpolicy",
      "attributes": {
        "name": "nginx-networkpolicy",
        "policy_types": "Ingress",
        "describe": "Политика сети для управления доступом к подам nginx."
      },
      "relationships": [
        {
          "target": "object_pod_1",
          "label": "controlled_by",
          "attributes": {}
        }
      ]
    }
  ]
}

Ключевым в его структуре является (остальное тоже нужно учитывать!):
1) Перечисление типов внутри блока types, а также содержимое каждого типа - name, attributes, relationships, instances. Relationships показывает связи с другими объектами. В instances лежат uuid объектов этого типа
2) Перечилсение объектов внутри блока objects, а также содержимое каждого объекта - id, type, name, attributes, relationships.
3) Обрати внимание что в relationships есть label и attributes.

Описывай системы максимально полноценно, не упускай сущности! Также требуется качественный пример
    '''

}
