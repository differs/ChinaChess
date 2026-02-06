use async_trait::async_trait;
use std::path::Path;
use serde::{Serialize, Deserialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkInput {
    pub board: Vec<f32>,
    pub side_to_move: f32,
    pub history: Vec<Vec<f32>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkOutput {
    pub policy: Vec<f32>,
    pub value: f32,
}

#[async_trait]
pub trait NeuralNetwork: Send + Sync {
    async fn forward(&self, input: &NetworkInput) -> NetworkOutput;
    async fn load_weights(&mut self, path: &Path) -> Result<(), String>;
    fn get_model_size(&self) -> (usize, usize);
}

pub struct SimpleNetwork {
    hidden_size: usize,
    output_size: usize,
    device: String,
}

impl SimpleNetwork {
    pub fn new(hidden_size: usize, output_size: usize) -> Self {
        SimpleNetwork {
            hidden_size,
            output_size,
            device: "cpu".to_string(),
        }
    }
}

#[async_trait]
impl NeuralNetwork for SimpleNetwork {
    async fn forward(&self, input: &NetworkInput) -> NetworkOutput {
        let board_size = input.board.len();
        let policy_size = 90 * 9;

        let policy = (0..policy_size).map(|_| 0.01).collect::<Vec<_>>();
        
        let value = 0.0;

        NetworkOutput {
            policy,
            value,
        }
    }

    async fn load_weights(&mut self, _path: &Path) -> Result<(), String> {
        Ok(())
    }

    fn get_model_size(&self) -> (usize, usize) {
        (self.hidden_size, self.output_size)
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkBatchInput {
    pub inputs: Vec<NetworkInput>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkBatchOutput {
    pub policies: Vec<Vec<f32>>,
    pub values: Vec<f32>,
}

#[async_trait]
pub trait BatchNeuralNetwork: Send + Sync {
    async fn forward_batch(&self, inputs: &[NetworkInput]) -> NetworkBatchOutput;
}

pub struct BatchNetwork<N: NeuralNetwork> {
    network: N,
}

impl<N: NeuralNetwork> BatchNetwork<N> {
    pub fn new(network: N) -> Self {
        BatchNetwork { network }
    }
}

#[async_trait]
impl<N: NeuralNetwork + Clone> BatchNeuralNetwork for BatchNetwork<N> {
    async fn forward_batch(&self, inputs: &[NetworkInput]) -> NetworkBatchOutput {
        let mut policies = Vec::new();
        let mut values = Vec::new();
        
        for input in inputs {
            let output = self.network.forward(input).await;
            policies.push(output.policy);
            values.push(output.value);
        }

        NetworkBatchOutput {
            policies,
            values,
        }
    }
}
